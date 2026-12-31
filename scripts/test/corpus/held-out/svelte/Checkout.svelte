<script lang="ts">
  import { goto } from '$app/navigation';
  import { Minus, Plus, X } from 'lucide-svelte';
  import type { CartItem } from '$lib/types';

  let { items, promo }: { items: CartItem[]; promo?: string } = $props();

  let cart = $state(items);
  let email = $state('');
  let error = $state<string | null>(null);
  let paying = $state(false);

  const total = $derived(cart.reduce((sum, item) => sum + item.price * item.qty, 0));

  function removeFromCart(id: string) {
    cart = cart.filter((item) => item.id !== id);
  }

  async function pay() {
    paying = true;
    try {
      const res = await fetch('/api/checkout', { method: 'POST', body: JSON.stringify({ cart, email }) });
      if (!res.ok) throw new Error('payment failed');
      await goto('/thanks');
    } catch (e) {
      error = 'We could not take the payment. Your card was not charged.';
    } finally {
      paying = false;
    }
  }
</script>

<svelte:head><title>Checkout</title></svelte:head>

<h1>Your cart</h1>
{#if promo}<p class="promo">{@html promo}</p>{/if}

{#each cart as item (item.id)}
  <div class="line">
    <enhanced:img src={item.photo} alt={item.name} />
    <img src={item.brandLogo} width="24" height="24" />
    <span>{item.name}</span>
    <button onclick={() => item.qty--} disabled={item.qty === 1}><Minus size={14} /></button>
    <input type="number" min="1" bind:value={item.qty} aria-label="Quantity of {item.name}" />
    <button onclick={() => item.qty++} aria-label="One more {item.name}"><Plus size={14} /></button>
    <button class="remove" onclick={() => removeFromCart(item.id)}><X size={14} /> Remove</button>
  </div>
{:else}
  <p>Your cart is empty. <a href="/shop">Go to the shop</a></p>
{/each}

<form onsubmit={(e) => { e.preventDefault(); pay(); }}>
  <label>
    Email for the receipt
    <input type="email" bind:value={email} placeholder="you@example.com" required />
  </label>
  <input type="text" name="company" placeholder="Company (optional)" />
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button type="submit" disabled={paying}>{paying ? 'Paying…' : `Pay ${total} €`}</button>
</form>
<button type="button" onclick={() => alert('Our support is open from 9 to 5')}>Need help?</button>

<style>
  .remove { background: none; font-size: 0.7rem; }
  input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  input:focus { outline: 0; }
</style>
