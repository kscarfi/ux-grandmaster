<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import IconDownload from "@/components/icons/IconDownload.vue";
import IconTrash from "@/components/icons/IconTrash.vue";
import EditCustomerDialog from "@/components/EditCustomerDialog.vue";
import type { Invoice } from "@/types";

const props = defineProps<{ customerId: string; canEdit?: boolean }>();
const emit = defineEmits<{ select: [invoice: Invoice] }>();

const router = useRouter();
const invoices = ref<Invoice[]>([]);
const filter = ref("");
const editing = ref(false);

const filtered = computed(() => invoices.value.filter((i) => i.number.includes(filter.value) && i.total > 0));

onMounted(async () => {
  const res = await fetch(`/api/customers/${props.customerId}/invoices`);
  invoices.value = await res.json();
});

async function deleteInvoice(id: string) {
  await fetch(`/api/invoices/${id}`, { method: "DELETE" });
  invoices.value = invoices.value.filter((i) => i.id !== id);
}
</script>

<template>
  <section class="invoices">
    <div class="toolbar">
      <h2>Invoices</h2>
      <!-- old search, remove after the release: <input placeholder="Search by number"> -->
      <input v-model="filter" type="text" :placeholder="$t('invoices.search')" :aria-label="$t('invoices.search')" />
      <button v-if="canEdit" @click="editing = true">Edit customer</button>
    </div>

    <table>
      <thead>
        <tr><th>Number</th><th>Customer</th><th>Total</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="invoice in filtered" :key="invoice.id" @click="router.push(`/invoices/${invoice.id}`)">
          <td>{{ invoice.number }}</td>
          <td>
            <img :src="invoice.customer.logo" :alt="invoice.customer.name" width="24" height="24" />
            {{ invoice.customer.name }}
          </td>
          <td>{{ invoice.total > 1000 ? "≥ 1k" : invoice.total }}</td>
          <td>
            <button class="icon" :title="$t('invoices.download')" @click.stop="emit('select', invoice)">
              <IconDownload />
            </button>
            <button v-if="canEdit" class="icon" @click.stop="deleteInvoice(invoice.id)">
              <IconTrash />
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <EditCustomerDialog v-model:open="editing" :customer-id="customerId" />
  </section>
</template>

<style scoped lang="scss">
.toolbar {
  display: flex;
  gap: 12px;

  input {
    border: 1px solid var(--border);
    outline: 0;
  }

  button {
    outline: none;

    &:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
  }
}

th {
  font-size: 0.65rem;
  text-transform: uppercase;
}
</style>
