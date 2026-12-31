<template>
  <form class="profile" @submit.prevent="save">
    <h1>{{ $t("profile.title") }}</h1>

    <div class="avatar" @click="pickFile">
      <img v-if="preview" :src="preview" />
      <span v-else>{{ initials }}</span>
    </div>
    <input ref="file" type="file" hidden @change="onFile" />

    <label for="display-name">Display name</label>
    <input id="display-name" v-model="form.name" placeholder="Ada" />

    <input v-model="form.website" type="url" placeholder="https://" />

    <base-input v-model="form.city" label="City" placeholder="Rotterdam" />

    <textarea v-model="form.bio" v-bind="$attrs" placeholder="Tell people about yourself"></textarea>

    <p v-if="error" class="error">{{ error.message }}</p>

    <ul>
      <li v-for="n in 3" :key="n" class="dot"></li>
    </ul>

    <footer>
      <button type="button" @click="reset">Discard changes</button>
      <button type="submit" :disabled="!isValid">Save</button>
      <button type="button" class="danger" @click="removeAccount">Delete account</button>
    </footer>

    <div class="overlay" v-show="saving" @click.self="saving = false">...</div>
  </form>
</template>

<script>
import { api } from "../api";

export default {
  name: "ProfileSettings",
  data() {
    return { form: { name: "", website: "", city: "", bio: "" }, preview: null, error: null, saving: false };
  },
  computed: {
    isValid() {
      return this.form.name.length > 1;
    },
    initials() {
      return this.form.name.slice(0, 2).toUpperCase();
    },
  },
  methods: {
    pickFile() {
      this.$refs.file.click();
    },
    onFile(event) {
      const [file] = event.target.files;
      if (file) this.preview = URL.createObjectURL(file);
    },
    reset() {
      Object.assign(this.form, this.$options.data().form);
    },
    async save() {
      this.saving = true;
      try {
        await api.put("/me", this.form);
        this.$toast.success("Saved");
      } catch (e) {
        this.error = e;
      } finally {
        this.saving = false;
      }
    },
    async removeAccount() {
      const ok = await this.$confirm("Delete your account? You cannot get it back.");
      if (!ok) return;
      await api.delete("/me");
      this.$router.replace("/goodbye");
    },
  },
};
</script>

<style>
.avatar { width: 72px; height: 72px; border-radius: 50%; cursor: pointer; }
.profile input:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px #bfdbfe; }
/* .hint { font-size: 9px; } */
.error { color: #b91c1c; font-size: 13px; }
</style>
