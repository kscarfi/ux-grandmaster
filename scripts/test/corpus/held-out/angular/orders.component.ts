import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { OrdersService } from './orders.service';
import { ConfirmDialog } from '../shared/confirm-dialog';

@Component({
  selector: 'app-orders',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Orders</h1>
    @if (loading()) { <mat-spinner diameter="32" /> }
    <table mat-table [dataSource]="orders()">
      @for (order of orders(); track order.id) {
        <tr (click)="open(order)" [class.late]="order.late">
          <td>{{ order.number }}</td>
          <td><img [src]="order.customer.photo" [attr.alt]="order.customer.name" /></td>
          <td>
            <button mat-icon-button (click)="cancel(order); $event.stopPropagation()"><mat-icon>close</mat-icon></button>
            <button mat-icon-button aria-label="Print" (click)="print(order)"><mat-icon>print</mat-icon></button>
          </td>
        </tr>
      } @empty {
        <tr><td colspan="3">No orders match your filter.</td></tr>
      }
    </table>
    <input type="search" placeholder="Search orders" (input)="query.set($any($event.target).value)" />
    <button mat-button type="submit" [disabled]="!canSubmit()">OK</button>
  `,
  styles: [`
    tr.late { color: #b91c1c; }
    .hint { font-size: 9px; }
  `],
})
export class OrdersComponent {
  private readonly service = inject(OrdersService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly loading = signal(true);
  readonly query = signal('');
  readonly all = signal<Order[]>([]);
  readonly orders = computed(() => this.all().filter((o) => o.number.includes(this.query())));
  readonly canSubmit = computed(() => this.orders().length > 0);

  cancel(order: Order) {
    this.dialog.open(ConfirmDialog, { data: { title: `Cancel order ${order.number}?` } }).afterClosed().subscribe((yes) => {
      if (yes) this.service.cancel(order.id).subscribe({ error: (e) => this.snack.open(e.message, 'Close') });
    });
  }
}
