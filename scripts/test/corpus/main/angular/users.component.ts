import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { UserService } from './user.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Users</h1>
    <input type="text" [formControl]="search" placeholder="Filter users">

    @if (users().length) {
      <ul>
        @for (user of filtered(); track user.id) {
          <li>
            <img [src]="user.photo" [alt]="user.name">
            <img [src]="user.flag">
            <a [routerLink]="['/users', user.id]">{{ user.name }}</a>
            <span class="badge" (click)="toggleAdmin(user)">{{ user.admin ? 'Admin' : 'Member' }}</span>
            <button type="button" [attr.aria-label]="'Email ' + user.name" (click)="mail(user)">
              <mat-icon>mail</mat-icon>
            </button>
            <button type="button" (click)="deleteUser(user.id)">
              <mat-icon>delete</mat-icon>
            </button>
          </li>
        }
      </ul>
    } @else {
      <p>No users match this filter.</p>
    }
  `,
  styles: [`
    .badge { font-size: 10px; padding: 2px 6px; }
    button:focus { outline: none; }
  `],
})
export class UsersComponent {
  private readonly service = inject(UserService);
  readonly users = signal(this.service.snapshot());
  readonly search = new FormControl('', { nonNullable: true });
  readonly filtered = computed(() => this.users().filter((u) => u.name.includes(this.search.value)));

  toggleAdmin(user: { id: string; admin: boolean }) {
    this.service.update(user.id, { admin: !user.admin });
  }

  mail(user: { email: string }) {
    window.location.href = `mailto:${user.email}`;
  }

  deleteUser(id: string) {
    this.service.delete(id).subscribe(() => this.users.update((list) => list.filter((u) => u.id !== id)));
  }
}
