<script lang="ts">
  import { fade } from "svelte/transition";
  import { Check, Trash2, X } from "lucide-svelte";
  import type { Todo } from "$lib/types";

  interface Props {
    title: string;
    icon?: string;
    alt?: string;
  }

  let { title, icon, alt = "" }: Props = $props();
  let todos = $state<Todo[]>([]);
  let draft = $state("");
  let done = $derived(todos.filter((t) => t.done).length);

  $effect(() => {
    fetch("/api/todos")
      .then((r) => r.json())
      .then((data) => (todos = data))
      .catch(() => (failed = true));
  });

  let failed = $state(false);

  function add(event: SubmitEvent) {
    event.preventDefault();
    if (draft.length < 1) return;
    todos.push({ id: crypto.randomUUID(), text: draft, done: false });
    draft = "";
  }

  function removeTodo(id: string) {
    todos = todos.filter((t) => t.id !== id);
  }
</script>

<header>
  {#if icon}
    <img src={icon} {alt} width="32" />
  {/if}
  <h1>{title}</h1>
  <img src="/confetti.gif" class:hidden={done < 5} />
</header>

{#if failed}
  <p role="alert">We could not load your list. Reload to try again.</p>
{/if}

<form onsubmit={add}>
  <input bind:value={draft} placeholder="Add a task" />
  <button type="submit" aria-label="Add task"><Check size={16} /></button>
</form>

<ul>
  {#each todos as todo (todo.id)}
    <li transition:fade>
      <label>
        <input type="checkbox" bind:checked={todo.done} />
        <span class={todo.done ? "line-through" : ""}>{todo.text}</span>
      </label>
      <button class="ghost" onclick={() => removeTodo(todo.id)}>
        <Trash2 size={16} />
      </button>
    </li>
  {/each}
</ul>

<p class="count">{done} of {todos.length} done</p>

<style>
  .ghost {
    background: none;
    border: 0;
  }
  .ghost:focus:not(:focus-visible) {
    outline: none;
  }
  .count {
    font-size: 11px;
  }
</style>
