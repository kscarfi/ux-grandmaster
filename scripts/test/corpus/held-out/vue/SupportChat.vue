<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useFetch } from '@vueuse/core'
import { XMarkIcon, PaperAirplaneIcon } from '@heroicons/vue/24/outline'

interface Message { id: number; from: 'me' | 'agent'; body: string; image?: string }

const props = defineProps<{ ticketId: string }>()
const emit = defineEmits<{ close: []; remove: [id: number] }>()

const open = ref(true)
const text = ref('')
const failed = ref('')
const messages = ref<Message[]>([])
const canSend = computed(() => text.value.trim().length > 0 && !sending.value)
const sending = ref(false)

onMounted(async () => {
  const { data } = await useFetch(`/api/tickets/${props.ticketId}`).json()
  messages.value = data.value.messages
})

async function send() {
  sending.value = true
  try {
    await $fetch(`/api/tickets/${props.ticketId}`, { method: 'POST', body: { text: text.value } })
    text.value = ''
    await nextTick()
  } catch (err) {
    failed.value = String(err)
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <aside v-if="open" class="chat" @keydown.esc="open = false">
    <header>
      <h2>Support</h2>
      <button type="button" class="chat__close" @click="emit('close')">
        <XMarkIcon class="size-5" />
      </button>
    </header>

    <p v-if="!messages.length" class="chat__empty">Ask us anything. We answer within an hour.</p>
    <ul v-else>
      <li v-for="message in messages" :key="message.id" :class="['bubble', message.from]">
        <p>{{ message.body }}</p>
        <img v-if="message.image" :src="message.image" class="bubble__image" @click="open = !open" />
        <button v-if="message.from === 'me'" :aria-label="`Delete message ${message.id}`" @click="emit('remove', message.id)">×</button>
      </li>
    </ul>

    <p v-if="failed" role="alert">Your message was not sent. {{ failed }}</p>

    <form @submit.prevent="send">
      <textarea v-model="text" rows="2" placeholder="Type your message" @keydown.enter.exact.prevent="send"></textarea>
      <button type="submit" :disabled="!canSend" title="Send message"><PaperAirplaneIcon /></button>
    </form>
  </aside>
</template>

<style scoped lang="scss">
.chat {
  position: fixed;
  inset: auto 1rem 1rem auto;

  textarea {
    border: 1px solid #d4d4d8;

    &:focus {
      outline: none;
    }
  }

  &__close {
    outline: none;

    &:focus-visible {
      box-shadow: 0 0 0 2px #2563eb;
    }
  }

  .bubble time {
    font-size: 11px;
  }
}
</style>
