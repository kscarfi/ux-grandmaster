// Cases that the review of 1.3.1 added. They were written after reading the rules, so they are a
// regression test and say nothing about code that the rules have not seen. For each rule: the kind
// of file, whether the rule must report the code, and the code.

export const REVIEW_CASES = {
  "icon-button-no-name": [
    [".tsx", true, `import { X } from "lucide-react";
export function Panel<T extends object>({ items, onClose }: Props<T>) {
  return (
    <button
      type="button"
      className={cn("rounded p-2", open && "bg-muted")}
      onClick={() => {
        if (a < b && c > d) onClose();
      }}
    >
      <X className="h-4 w-4" />
    </button>
  );
}`],
    [".tsx", false, `import { X } from "lucide-react";
export const A = () => <button onClick={onClose}><X /><span className="sr-only">Close</span></button>;`],
    [".tsx", true, `import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
export const A = ({ onRemove }: { onRemove: () => void }) => (
  <Button variant="ghost" size="icon" onClick={onRemove}>
    <Trash2 className="size-4" />
  </Button>
);`],
    [".tsx", true, `import { Trash2, Loader2 } from "lucide-react";
export const A = () => (
  <Button size="icon" disabled={busy}>
    {busy ? <Loader2 className="animate-spin" /> : <Trash2 />}
  </Button>
);`],
    [".tsx", true, `import { IconButton } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
export const A = () => <IconButton onClick={() => setOpen(true)}><DeleteIcon fontSize="small" /></IconButton>;`],
    [".tsx", false, `import { IconButton, Tooltip } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
export const A = () => <Tooltip title="Delete"><IconButton><DeleteIcon /></IconButton></Tooltip>;`],
    [".tsx", true, `import { FaHeart } from "react-icons/fa";
export default function Like() { return <button className="like" onClick={toggle}><FaHeart color={liked ? "red" : "gray"} /></button>; }`],
    [".jsx", true, `import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
export const A = () => <button onClick={next}><FontAwesomeIcon icon={faChevronRight} /></button>;`],
    [".jsx", true, "export const A = () => <button onClick={() => close()}>✕</button>;"],
    [".jsx", true, "export const A = () => <button onClick={() => close()}>&times;</button>;"],
    [".jsx", false, "export const A = () => <button onClick={() => inc()}>+</button>;"],
    [".tsx", true, `export const A = () => <button onClick={go}><img src="/arrow.svg" alt="" /></button>;`],
    [".tsx", false, `export const A = () => <button onClick={go}><img src="/arrow.svg" alt="Next" /></button>;`],
    [".tsx", false, `export const A = () => <button onClick={go}><svg viewBox="0 0 24 24"><title>Search</title><path d="M0 0" /></svg></button>;`],
    [".tsx", false, `import { Mail } from "lucide-react";
const label = \`Send \${n > 1 ? \`\${n} mails\` : "mail"}\`;
export const A = () => <button aria-label={label}><Mail /></button>;`],
    [".tsx", false, `import { Pencil } from "lucide-react";
export const A = () => <button onClick={edit} title="Edit"><Pencil /></button>;`],
    [".tsx", false, `import { Pencil } from "lucide-react";
export const A = () => <button onClick={edit}><Pencil /> {t("edit")}</button>;`],
    [".tsx", true, `import { Bell } from "lucide-react";
export const A = () => <button onClick={open} className="relative"><Bell />{unread > 0 && <span className="dot" />}</button>;`],
    [".tsx", true, `import { X } from "lucide-react";
export const A = () => (
  <button
    // close the panel => now
    onClick={() => close()} /* a > b */
  >
    <X />
  </button>
);`],
    [".tsx", false, `import { X } from "lucide-react";
export const A = () => <button {...{ "aria-label": "Close" }}><X /></button>;`],
    [".tsx", true, `import { X } from "lucide-react";
export const A = () => <button {...register("x")} onClick={c}><X /></button>;`],
    [".tsx", true, `import { X } from "lucide-react";
export const A = () => <Button<"a"> onClick={c}><X /></Button>;`],
    [".tsx", true, `import { X } from "lucide-react";
const re = /["'\`<{]/g;
export const A = () => <button onClick={() => s.replace(/"/g, "'")}><X /></button>;`],
    [".tsx", true, `import { X } from "lucide-react";
const n = (a + b) / 2; const m = c / d; const q = "x";
export const A = () => <button onClick={c}><X /></button>;`],
    [".tsx", true, `import { X } from "lucide-react";
export const A = () => <p>Don't stop</p>;
export const B = () => <button onClick={c}><X /></button>;`],
    [".tsx", true, `import { X } from "lucide-react";
export const A = () => <p>5 {"<"} 6 and {'{'} brace {/* comment with ' */}</p>;
export const B = () => <button onClick={c}><X /></button>;`],
    [".tsx", true, `import { X } from "lucide-react";
function first<T>(xs: T[]): T | undefined { return xs[0]; }
const isSmall = (n: number) => n < 10 && n > 2;
const z = <T extends unknown>(x: T) => x;
export const B = () => <button onClick={c}><X /></button>;`],
    [".tsx", true, `import { X } from "lucide-react";
const msg = \`a \${cond ? \`<b>\${x}</b>\` : "}"} \`;
export const B = () => <button onClick={c}><X /></button>;`],
    [".jsx", true, `import { X } from "lucide-react";
export const B = () => <><button onClick={c}><X /></button></>;`],
    [".vue", true, `<template><button @click="n = a > b ? 1 : 2"><i class="fa fa-times"></i></button></template>`],
    [".vue", false, `<template><button @click="close" :aria-label="$t('close')"><i class="fa fa-times"></i></button></template>`],
    [".vue", false, `<template lang="pug">
button(@click="close")
  i.fa.fa-times
</template>
<script>const a = 1</script>`],
    [".svelte", true, `<script>import { X } from 'lucide-svelte'; let a = 1;</script>
<button onclick={() => (open = false)}><X size={16} /></button>`],
    [".svelte", true, `<script>import X from '~icons/lucide/x';</script>
<button on:click={close}><X /></button>`],
    [".html", true, `<button mat-icon-button (click)="a > b ? x() : y()"><mat-icon>close</mat-icon></button>`],
    [".html", true, `<button class="navbar-toggler"><span></span><span></span><span></span></button>`],
    [".html", false, `<button><i class="fas fa-search"></i> <span class="visually-hidden">Search</span></button>`],
    [".html", true, `<button><svg><use href="#x"/></svg>
</button>`],
    [".html", false, `<label id="l">Close</label><button aria-labelledby="l"><svg></svg></button>`],
    [".js", true, `import { X } from "react-feather";
export default function A() { return <button onClick={() => c()}><X/></button>; }`],
    [".tsx", true, `import { X, Plus } from "lucide-react";
const B = forwardRef<HTMLButtonElement, Props>(({ a, b }, ref) => (<button ref={ref} onClick={a}><X /></button>));`],
    [".tsx", true, `import { X, Plus } from "lucide-react";
const [m, setM] = useState<Map<string, X>>(new Map()); const r: React.FC<Props> = () => <button onClick={a}><X /></button>;`],
    [".tsx", true, `import { X, Plus } from "lucide-react";
for (let i = 0; i < items.length; i++) { if (items[i] > max) max = items[i]; }
export const B = () => <button onClick={a}><X /></button>;`],
    [".tsx", true, `import { X, Plus } from "lucide-react";
const x = y as Array<{ a: string }>;
if (a <b && c> d) {}
export const B = () => <button onClick={a}><X /></button>;`],
    [".tsx", true, `import { X, Plus } from "lucide-react";
const isUrl = /^https?:\\/\\/[^"'<>]+$/.test(s);
export const B = () => <button onClick={a}><X /></button>;`],
    [".tsx", true, `import { X, Plus } from "lucide-react";
const n = total / count; const pct = \`\${(n / 2).toFixed(1)}%\`; const re = /[/"]/;
export const B = () => <button onClick={a}><X /></button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = () => <button><X /><VisuallyHidden>Close</VisuallyHidden></button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = () => <button><FormattedMessage id="x" /></button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = ({ children }) => <button className="x">{children}</button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = ({ icon, label }) => <button className="x">{icon}{label}</button>;`],
    [".tsx", true, `import { X, Plus } from "lucide-react";
export const B = () => <button aria-label=""><X /></button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = () => <button><X /> <kbd>K</kbd></button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = () => <button><X aria-hidden /><b>{n}</b></button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = () => <button><svg aria-label="Close"><path /></svg></button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = () => <button><X aria-label="Close" /></button>;`],
    [".tsx", false, `import { X, Plus } from "lucide-react";
export const B = () => <div>{/* <button><X /></button> */}</div>;`],
    [".tsx", true, `import { X, Plus } from "lucide-react";
export const B = () => (<div>
  <button
    type="button"
    onClick={async () => {
      const r = await fetch(\`/x/\${id}?a=\${b > c ? "1" : "2"}\`); // it's > ok
      if (r.status >= 400) { toast("}") }
    }}
    className="p-1"
  ><Plus className="h-3" /></button></div>);`],
    [".vue", false, `<template><button class="btn"><slot /></button></template>`],
    [".vue", false, `<template><button v-text="label" /></template>`],
    [".vue", true, `<template><button @click="x"><Icon name="mdi:close" /></button></template>`],
    [".svelte", false, "<button onclick={close}>{@render children()}</button>"],
    [".svelte", true, `<button onclick={close}><svg viewBox="0 0 1 1"><path d="M0"/></svg></button>`],
    [".svelte", true, `{#if open}<button on:click={() => { open = false; }}><i class="ph ph-x" /></button>{/if}`],
    [".html", false, `<button mat-icon-button [attr.aria-label]="'x' | translate"><mat-icon>x</mat-icon></button>`],
    [".html", true, `<button><span class="material-icons">delete</span></button>`],
    [".html", false, `<button><span class="material-icons" aria-hidden="true">delete</span> Delete</button>`],
    [".html", true, `<button><i class="bi bi-list"></i></button>`],
    [".html", false, "<button>{{ label }}</button>"],
    [".html", false, `<button id="b"></button><script>document.getElementById('b').textContent = 'x'</script>`],
    [".tsx", true, `import { Button } from "antd"; import { DeleteOutlined } from "@ant-design/icons";
export const B = () => <Button onClick={a}><DeleteOutlined /></Button>;`],
    [".tsx", true, `import { XMarkIcon } from "@heroicons/react/24/outline";
export const B = () => <Dialog.Close className="x"><XMarkIcon className="h-6" /></Dialog.Close>;`],
    [".tsx", true, `import TrashIcon from "../icons/trash.svg";
export const B = () => <button onClick={a}><TrashIcon /></button>;`],
    [".tsx", true, `import trash from "../icons/trash.svg";
export const B = () => <button onClick={a}><img src={trash} /></button>;`],
    [".tsx", true, `const EditIcon = () => <svg><path d="" /></svg>;
export const B = () => <button onClick={a}><EditIcon /></button>;`],
    [".tsx", true, `import { X } from "lucide-react";
export const B = () => <Dialog.Close onClick={a}><X /></Dialog.Close>;`],
    [".tsx", true, `import { X } from "lucide-react";
export const B = () => <DialogClose onClick={a}><X /></DialogClose>;`],
    [".html", false, `<button mat-icon-button attr.aria-label="Close {{ name }}"><mat-icon>x</mat-icon></button>`],
  ],
  "img-missing-alt": [
    [".tsx", true, `import Image from "next/image";
export const A = ({ p }) => <Image src={p.url} width={40} height={40} className="rounded" />;`],
    [".tsx", false, `import Image from "next/image";
export const A = ({ p }) => <Image src={p.url} alt={p.name} width={40} height={40} />;`],
    [".tsx", true, `export const A = ({ users }) => <div>{users.map(u => <img key={u.id} src={u.avatar} onError={(e) => { e.currentTarget.src = "/x.png"; }} />)}</div>;`],
    [".tsx", false, `// <img src="a.png">
/* <img src="b.png"> */
export const A = () => <p>x</p>;`],
    [".tsx", false, `const html = \`<img src="\${src}">\`;
export const A = () => <p>x</p>;`],
    [".tsx", false, `const re = /<img src="x">/g;
export const A = () => <p>x</p>;`],
    [".tsx", true, `const x = a < b; const y = c > d;
type M = Map<string, Array<number>>;
const f = <T,>(v: T) => v;
export const A = () => <img src="x.png" />;`],
    [".html", true, `<!doctype html><html lang="en"><body>
<script>const t = "<img src='x'>"; if (a < b) {}</script>
<img src=a.png>
</body></html>`],
    [".html", false, `<html lang="en"><body>
<script>const t = "<img src='x'>";</script></body></html>`],
    [".html", true, `<IMG SRC="a.gif">`],
    [".vue", false, `<script setup lang="ts">
const x = ref<Map<string, number>>(new Map())
</script>
<template>
  <img v-for="p in photos" :key="p.id" :src="p.url" v-bind:alt="p.title" />
</template>`],
    [".vue", false, `<template>
  <img v-bind="imgAttrs" />
</template>`],
    [".vue", true, `<template>
  <div v-if="a > b"><img :src="user.photo" class="x"></div>
</template>`],
    [".svelte", false, `<script lang="ts">
  let { src, alt }: Props = $props();
</script>
<img {src} {alt} />`],
    [".svelte", true, `{#each photos as p (p.id)}
  <img src={p.url} loading="lazy" />
{/each}`],
    [".html", false, `<img [src]="user.photo" [alt]="user.name">`],
    [".html", true, `<img ngSrc="logo.png" width="40" height="40">`],
    [".html", false, `<img [ngSrc]="u" attr.alt="{{ name }}">`],
    [".astro", true, `---
const { photo } = Astro.props;
---
<img src={photo.src} />`],
    [".astro", false, `---
import { Image } from 'astro:assets';
---
<Image src={photo} alt="Team" />`],
    [".ts", true, `@Component({ selector: 'a', template: \`<img [src]="u">\` }) export class A {}`],
    [".ts", true, `@Component({ selector: 'a', template: '<img [src]="u">' }) export class A {}`],
    [".html", false, "<textarea><img src=x></textarea>"],
    [".html", false, `<title><img src=x></title><style>a::after{content:"<img src=x>"}</style>`],
    [".html", true, `<p>a < b and c > d</p><img src="x">`],
    [".html", true, `<img
  src="x"
  data-x='a > b'
>`],
    [".svelte", false, `<img src="x" alt="{name}">`],
    [".svelte", false, "<img {...rest}>"],
    [".svelte", false, `{@html '<img src="x">'}`],
    [".tsx", true, "export const A = () => cond && <img src={x}/>;"],
    [".html", false, `<img [src]="u" attr.alt="{{ name }}">`],
    [".html", false, `<img [src]="u" alt="{{ name }}">`],
  ],
  "destructive-without-confirm": [
    [".tsx", true, `export default function Row({ user }: { user: User }) {
  const handleDelete = async () => {
    await fetch(\`/api/users/\${user.id}\`, { method: "DELETE" });
    router.refresh();
  };
  return <Button variant="destructive" onClick={handleDelete}>Delete user</Button>;
}`],
    [".tsx", false, `export default function Row({ user }: { user: User }) {
  async function onDelete() {
    if (!window.confirm("Delete user?")) return;
    await fetch(\`/api/users/\${user.id}\`, { method: "DELETE" });
  }
  return <Button onClick={onDelete}>Delete user</Button>;
}`],
    [".tsx", true, `const { mutate: deletePost } = useDeletePost();
return <button onClick={() => deletePost(post.id)}>Delete</button>;`],
    [".tsx", true, `const deleteMutation = useMutation({ mutationFn: api.remove });
return <button onClick={() => deleteMutation.mutate(post.id)}>Delete</button>;`],
    [".tsx", false, "return <AlertDialog><AlertDialogTrigger asChild><Button>Delete</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogAction onClick={() => deletePost(post.id)}>Delete post</AlertDialogAction></AlertDialogContent></AlertDialog>;"],
    [".tsx", false, `const handleDelete = (id) => { deleteItem(id); toast("Deleted", { action: { label: "Undo", onClick: () => restore(id) } }); };
return <button onClick={() => handleDelete(1)}>Delete</button>;`],
    [".vue", true, `<script setup>
async function deleteAccount() { await $fetch('/api/account', { method: 'DELETE' }) }
</script>
<template><button @click="deleteAccount">Delete account</button></template>`],
    [".svelte", true, `<script>
async function remove(id) { await fetch('/api/p/' + id, { method: 'DELETE' }); }
</script>
<button on:click={() => remove(p.id)}>Remove project</button>`],
    [".html", true, `<button type="button" (click)="deleteUser(user.id)">Delete</button>`],
    [".html", false, `<button onclick="deleteRow(4)">Delete</button><script>function deleteRow(id){ if(confirm('Sure?')) go(id); }</script>`],
    [".tsx", false, "return <button onClick={() => removeFilter(f)}>Remove filter</button>;"],
    [".tsx", true, `const handleDelete = async (id: string) => {
  setDeletingId(id);
  await fetch("/api/x/" + id, { method: "DELETE" });
  setDeletingId(null);
};
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (id: string) => {
  setIsDeleting(true);
  try { await deleteProject(id); toast.success("Project deleted"); } finally { setIsDeleting(false); }
};
return <Button variant="destructive" onClick={() => handleDelete(p.id)} disabled={isDeleting}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (e) => { e.preventDefault(); await axios.delete(\`/api/x/\${id}\`); navigate("/"); };
return <button onClick={handleDelete}>Delete</button>;`],
    [".tsx", true, `return <button onClick={async () => { await supabase.from("notes").delete().eq("id", note.id); router.refresh(); }}><Trash /></button>;`],
    [".tsx", true, `return <DropdownMenuItem className="text-destructive" onSelect={() => deleteProject(p.id)}>Delete</DropdownMenuItem>;`],
    [".tsx", true, "return <Pressable onPress={() => deleteNote(n.id)}><Text>Delete</Text></Pressable>;"],
    [".tsx", true, "return <button onClick={() => { startTransition(() => deleteTodo(todo.id)); }}>x</button>;"],
    [".vue", true, `<template><v-btn color="red" @click="store.deleteProject(p.id)">Delete</v-btn></template>`],
    [".tsx", true, `const handleDelete = async (id) => { await deleteProject(id); };
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (id) => { setIsDeleting(true); await deleteProject(id); setIsDeleting(false); };
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (id) => { setDeleting(true); await deleteProject(id); setDeleting(false); };
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (id) => { setDeletingId(id); await deleteProject(id); };
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (id) => { setLoading(true); await deleteProject(id); setLoading(false); };
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (id) => { setPending(true); await deleteProject(id); };
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (id) => { setIsRemoving(true); await deleteProject(id); };
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, `const handleDelete = async (id) => { await ensureSession(); await deleteProject(id); };
return <Button onClick={() => handleDelete(p.id)}>Delete</Button>;`],
    [".tsx", true, "return <Button onClick={() => deleteTimesheet(t.id)}>Delete</Button>;"],
    [".tsx", true, "return <Button onClick={() => deleteMeasurement(t.id)}>Delete</Button>;"],
    [".tsx", true, "return <Button onClick={() => deleteSheet(t.id)}>Delete</Button>;"],
    [".tsx", true, `return <button onClick={async () => { await supabase.from("notes").delete().eq("id", id); }}>Delete</button>;`],
    [".tsx", true, `return <button onClick={() => db.collection("notes").doc(id).delete()}>Delete</button>;`],
    [".tsx", true, "return <button onClick={() => { setDeleting(true); deleteNote(id); }}>Delete</button>;"],
    [".vue", true, `<script setup>
const deleting = ref(false)
async function deleteAccount() { deleting.value = true; await $fetch('/api/account', { method: 'DELETE' }); deleting.value = false }
</script>
<template><button @click="deleteAccount">Delete account</button></template>`],
    [".tsx", true, `export function Row({ post }) {
  const [isDeleting, setIsDeleting] = useState(false);
  async function handleDelete() {
    setIsDeleting(true);
    const res = await fetch(\`/api/posts/\${post.id}\`, { method: "DELETE" });
    if (!res.ok) toast.error("Could not delete the post.");
    setIsDeleting(false);
  }
  return (
    <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
      {isDeleting ? "Deleting..." : "Delete post"}
    </Button>
  );
}`],
  ],
  "focus-outline-removed": [
    [".css", true, `*:focus { outline: none; }
.btn:focus-visible { box-shadow: 0 0 0 3px blue; }`],
    [".css", true, `:focus { outline: none }
/* use :focus-visible later */`],
    [".css", false, ":focus:not(:focus-visible) { outline: none; }"],
    [".css", false, `.input { border: 1px solid #ccc; outline: none; }
.input:focus { border-color: blue; box-shadow: 0 0 0 2px lightblue; }`],
    [".css", true, `.input { border: 1px solid #ccc; outline: none; }
.button:focus { border-color: blue; }`],
    [".scss", true, `.btn {
  &:focus { outline: 0; }
  &.primary:focus-visible { outline: 2px solid blue; }
}`],
    [".scss", false, `.btn {
  outline: none;
  &:focus-visible { @include focus-ring; }
}`],
    [".tsx", false, `export const A = () => <input className="border outline-none focus:border-blue-500 focus:ring-1" />;`],
    [".tsx", true, `export const A = () => <input className="border px-3 py-2 outline-none" />;`],
    [".tsx", true, `export const A = () => <button style={{ outline: "none", border: 0 }}>Save</button>;`],
    [".tsx", true, `const Button = styled.button\`
  outline: none;
  &:hover { color: red; }
\`;`],
    [".tsx", false, `const Button = styled.button\`
  outline: none;
  &:focus-visible { box-shadow: 0 0 0 2px red; }
\`;`],
    [".html", true, `<html lang="en"><head><style>a:focus { outline: none; }</style></head></html>`],
    [".vue", true, `<template><button>x</button></template>
<style scoped lang="scss">
button { &:focus { outline: none; } }
</style>`],
    [".css", false, `.a::after { content: "outline: none"; }`],
    [".css", false, "/* button:focus { outline: none; } */"],
    [".css", true, `button:focus { outline: none !important; }
button:focus-visible { outline: 2px solid blue; }`],
    [".css", true, `.dropdown:focus-within .dropdown-menu { opacity: 1; }
input:focus { outline: none; }`],
    [".css", true, `.nav li:focus-within > ul { opacity: 1; transform: none; }
.search-input { border: 0; outline: none; }`],
    [".css", true, `.panel:focus-within { border-color: blue; }
textarea { outline: none; }
button:focus { outline: none; }`],
    [".css", true, `.dropdown:focus-within .dropdown-menu { opacity: 1; }
button:focus { outline: none; }`],
    [".css", false, `.search-wrap:focus-within { box-shadow: 0 0 0 2px blue; }
.search-wrap input { outline: none; }`],
    [".css", true, `.card:focus-within { box-shadow: 0 2px 8px #0003; }
.login-field { border: 1px solid #ccc; outline: none; }`],
  ],
  "clickable-non-button": [
    [".tsx", true, `export const A = () => <div className="card" onClick={() => router.push(\`/p/\${id}\`)}><h3>{name}</h3></div>;`],
    [".tsx", false, "export const A = () => <Card onClick={() => go()}><h3>{name}</h3></Card>;"],
    [".tsx", false, "export const A = () => <div onClick={(e) => e.stopPropagation()}><Form /></div>;"],
    [".tsx", true, `export const A = () => <tr key={r.id} onClick={() => select(r)} className="cursor-pointer"><td>{r.name}</td></tr>;`],
    [".html", true, `<div class="tile" onclick="openTile(3)">Tile</div>`],
    [".svelte", true, "<div onclick={() => (open = !open)}>Menu</div>"],
    [".vue", true, `<template><li v-for="o in opts" :key="o" v-on:click="pick(o)">{{ o }}</li></template>`],
    [".html", true, `<li *ngFor="let o of opts" (click)="pick(o)">{{ o }}</li>`],
    [".tsx", false, `export const A = () => <span role="button" tabIndex={0} onClick={go} onKeyDown={k}>Go</span>;`],
    [".tsx", false, "export const B = () => <div onClick={onClick} {...rest}>x</div>;"],
    [".tsx", false, "export const B = () => <label onClick={go}>x</label>;"],
    [".tsx", false, `export const B = () => <div className="fixed inset-0 bg-black/50" onClick={onClose} />;`],
    [".tsx", false, `export const B = () => <div onClick={() => inputRef.current?.focus()}><input ref={inputRef} aria-label="x" /></div>;`],
    [".tsx", true, "export const B = () => <div onClick={onClick} onKeyDown={k} tabIndex={0}>x</div>;"],
  ],
  "placeholder-as-label": [
    [".tsx", true, `export const A = () => (
  <form>
    <label htmlFor="email">Email</label>
    <input id="email" type="email" placeholder="you@example.com" />
    <input type="password" placeholder="Password" />
  </form>);`],
    [".tsx", false, `export const A = () => (
  <label>Email <input type="email" placeholder="you@example.com" /></label>);`],
    [".tsx", false, `export const A = () => (
  <FormField control={form.control} name="email" render={({ field }) => (
    <FormItem><FormLabel>Email</FormLabel><FormControl><Input placeholder="you@example.com" {...field} /></FormControl></FormItem>)} />);`],
    [".tsx", false, `const id = useId();
export const A = () => (<><Label htmlFor={id}>Email</Label><Input id={id} placeholder="you@example.com" /></>);`],
    [".tsx", true, `export const A = () => <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Your name" />;`],
    [".vue", true, `<template><input v-model="email" type="email" placeholder="Email address" /></template>`],
    [".svelte", true, `<input bind:value={name} placeholder="Name" />`],
    [".html", false, `<mat-form-field><mat-label>Name</mat-label><input matInput placeholder="Ex. Ada"></mat-form-field>`],
    [".html", true, `<input [(ngModel)]="name" [placeholder]="'NAME' | translate">`],
    [".tsx", false, `export const B = () => <Input label="Email" placeholder="x" />;`],
    [".tsx", false, `export const B = () => <TextField label="Email" placeholder="x" />;`],
    [".tsx", false, `export const B = () => <Field><FieldLabel>Email</FieldLabel><Input placeholder="x" /></Field>;`],
    [".tsx", true, `export const B = () => <div><label htmlFor="a">A</label><input id="a" placeholder="x" /><input id="b" placeholder="Phone" /></div>;`],
    [".tsx", true, `export const B = () => <input {...register("email")} placeholder="Email" />;`],
    [".tsx", true, `export const B = () => <input className="x" placeholder="Email" type="email" name="email" required />;`],
  ],
  "zoom-disabled": [
    [".html", true, `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">`],
    [".html", false, `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5">`],
    [".tsx", true, `export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };`],
    [".html", true, `<meta content="width=device-width,user-scalable=0" name="viewport"/>`],
  ],
  "positive-tabindex": [
    [".tsx", true, "export const A = () => <input tabIndex={2} />;"],
    [".tsx", false, "export const A = () => <div tabIndex={-1} />;"],
    [".html", false, `<div [tabIndex]="active ? 0 : -1"></div>`],
  ],
  "html-missing-lang": [
    [".tsx", true, "export default function RootLayout({ children }) { return (<html><body>{children}</body></html>); }"],
    [".tsx", false, "export default function RootLayout({ children }) { return (<html lang={locale}><body>{children}</body></html>); }"],
    [".astro", true, `---
---
<html><head></head><body><slot /></body></html>`],
    [".html", false, `<!-- <html> --><html lang="tr">`],
  ],
  "autoplay-media": [
    [".tsx", true, `export const A = () => <video src="/hero.mp4" autoPlay loop />;`],
    [".tsx", false, `export const A = () => <video src="/hero.mp4" autoPlay loop muted playsInline />;`],
    [".vue", true, `<template><audio :src="track" autoplay></audio></template>`],
    [".html", false, `<video autoplay="autoplay" muted="muted"></video>`],
    [".tsx", false, `export const A = () => <video autoPlay={inView} src="x" />;`],
  ],
  "heading-level-skip": [
    [".tsx", true, "export const A = () => <main><h1>Plans</h1><section><h3>Free</h3></section></main>;"],
    [".vue", false, "<template><main><h1>Plans</h1><section><h2>x</h2><h3>Free</h3></section><h2>y</h2></main></template>"],
    [".tsx", false, "const A = () => <h1>a</h1>; const B = () => <h4>b</h4>;"],
    [".html", true, "<h2>a</h2><h2>b</h2><h5>c</h5>"],
    [".html", false, "<h3>a</h3><h1>b</h1><h2>c</h2>"],
  ],
  "native-blocking-dialog": [
    [".tsx", true, `const onSubmit = () => { alert("Saved!"); };
return <form onSubmit={onSubmit} />;`],
    [".tsx", false, `import { confirm } from "@/lib/confirm";
const x = async () => { if (await confirm("Sure?")) go(); };
return <p />;`],
    [".tsx", false, `import { Alert } from "react-native";
Alert.alert("Title"); return <p />;`],
    [".ts", false, "export async function prompt(q: string): Promise<string> { return ask(q); }"],
    [".js", false, `// alert("debug")
const s = "alert('x')";`],
    [".html", true, `<button onclick="if(!confirm('Sure?')) return false">Delete it</button>`],
    [".svelte", true, `<button onclick={() => { if (window.confirm("Sure?")) del(); }}>Delete it</button>`],
    [".tsx", false, `const { confirm } = useConfirm(); const f = async () => { const ok = await confirm({ title: "x" }); };
return <p />;`],
    [".tsx", false, `const confirm = useConfirm(); const f = async () => { const ok = await confirm({ title: "x" }); };
return <p />;`],
    [".tsx", true, `const f = async () => { const name = prompt("Name?"); };
return <p />;`],
    [".tsx", false, `const x = { confirm: true, onOk: () => modal.confirm({}) };
return <p />;`],
  ],
  "raw-error-shown": [
    [".tsx", true, `if (error) return <div className="text-red-500">Error: {error.message}</div>;`],
    [".tsx", true, `try { await save(); } catch (e) { setError((e as Error).message); }
return <p>{error}</p>;`],
    [".tsx", false, `try { await save(); } catch (e) { console.error(e.message); setError("Could not save. Try again."); }
return <p>{error}</p>;`],
    [".tsx", false, "{errors.email && <p>{errors.email.message}</p>}"],
    [".vue", true, `<template><p v-if="error">{{ error.message }}</p></template>`],
    [".svelte", true, "{#await promise}<p>Loading</p>{:then x}<p>{x}</p>{:catch error}<p>{error.message}</p>{/await}"],
    [".html", true, `<p *ngIf="error">{{ error.message }}</p>`],
    [".js", true, "fetch('/x').catch(err => { document.getElementById('msg').textContent = err.message; });"],
    [".tsx", false, `throw new Error(\`Failed: \${error.message}\`);
return <p />;`],
    [".tsx", true, `try { await save(); } catch (e) { toast.error(t("save_failed") + ": " + e.message); }
return <p />;`],
    [".tsx", true, `try { await save(); } catch (e) { toast.error(t("save_failed", { reason: e.message })); }
return <p />;`],
    [".tsx", true, `try { await save(); } catch (e: any) { Toast.show(_(msg\`Failed to save image: \${String(e)}\`), { type: 'error' }) }
return <p />;`],
    [".tsx", true, `try { await save(); } catch (e: unknown) { setError(e instanceof Error ? e.message : "Something went wrong"); }
return <p>{error}</p>;`],
    [".tsx", true, `try { await save(); } catch (e: unknown) { const message = e instanceof Error ? e.message : "Something went wrong"; setError(message); }
return <p>{error}</p>;`],
    [".tsx", true, `try { await save(); } catch (e: unknown) { setState({ status: "error", message: (e as Error).message }); }
return <p>{state.message}</p>;`],
    [".tsx", true, `try { await save(); } catch (e: unknown) { setState((s) => ({ ...s, error: (e as Error).message })); }
return <p>{state.error}</p>;`],
    [".tsx", true, `return <Alert variant="destructive"><AlertDescription>{error?.message ?? "Unknown"}</AlertDescription></Alert>;`],
    [".tsx", true, "return <ErrorState description={mutation.error?.message} />;"],
    [".tsx", true, "return <pre>{JSON.stringify(error, null, 2)}</pre>;"],
    [".tsx", true, "return <pre>{error.stack}</pre>;"],
    [".tsx", true, `toast({ title: "Error", description: err.message, variant: "destructive" });
return <p />;`],
    [".tsx", true, `return <p role="alert">{\`Failed: \${error.message}\`}</p>;`],
    [".vue", true, `<script setup lang="ts">
const errorMessage = ref('')
async function go() { try { await login() } catch (e: any) { errorMessage.value = e.message } }
</script><template><p>{{ errorMessage }}</p></template>`],
    [".vue", true, `<script>
export default { data() { return { error: null } }, methods: { async go() { try { await x() } catch (e) { this.error = e.message } } } }
</script><template><p>{{ error }}</p></template>`],
    [".svelte", true, "<script>let error = $state(''); async function go() { try { await x() } catch (e) { error = e.message } }</script><p>{error}</p>"],
    [".ts", true, `@Component({ template: \`<p>{{ errorMessage }}</p>\` })
export class A { errorMessage = ''; go() { this.s.go().subscribe({ error: (err) => { this.errorMessage = err.message; } }); } }`],
    [".html", true, `<script>fetch("/x").catch((e) => { document.querySelector("#m").innerHTML = "Error: " + e.message; });</script>`],
    [".tsx", true, `catch (e: any) { Toast.show(\`Failed: \${String(e)}\`) }
return <p />;`],
    [".tsx", true, `catch (e: any) { toast.error(t("save_failed") + " " + e.message) }
return <p />;`],
    [".tsx", true, `catch (e: any) { toast.error(t("save_failed", { message: e.message })) }
return <p />;`],
    [".tsx", true, `import Toast from "react-native-toast-message";
catch (e) { Toast.show({ type: "error", text1: "Could not save", text2: e.message }) }
return <View />;`],
    [".tsx", true, `import Toast from "react-native-root-toast";
catch (e) { Toast.show(e.message) }
return <View />;`],
    [".tsx", true, `catch (e) { Alert.alert("Error", e.message) }
return <View />;`],
  ],
  "vague-button-label": [
    [".tsx", true, `export const A = () => <Button type="submit">Submit</Button>;`],
    [".tsx", true, `export const A = () => <Button type="submit">{loading ? "Please wait" : "Submit"}</Button>;`],
    [".tsx", true, `export const A = () => <a href="/docs">Click here</a>;`],
    [".tsx", false, `export const A = () => <Button type="submit">Submit application</Button>;`],
    [".tsx", true, "export const A = () => <Button>OK</Button>;"],
    [".tsx", false, `export const A = () => <Button aria-label="Send message">Send</Button>;`],
    [".html", true, `<input type="submit" value="Go">`],
    [".html", true, `<a href="/x">here</a>`],
  ],
  "disabled-submit": [
    [".tsx", true, `export const A = () => <button type="submit" disabled={!form.formState.isValid || isSubmitting}>Save</button>;`],
    [".vue", true, `<template><button :disabled="!isValid">Save</button></template>`],
    [".html", true, `<button type="submit" [disabled]="form.invalid">Save</button>`],
    [".tsx", false, "export const A = () => <button disabled={isPending}>Save</button>;"],
    [".tsx", true, `const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
export const A = () => <form><input value={email} aria-label="e" /><input value={password} aria-label="p" /><Button type="submit" disabled={!email || !password || loading}>Log in</Button></form>;`],
    [".svelte", true, `<button type="submit" disabled={!$form.valid}>Save</button>`],
  ],
  "tiny-text": [
    [".tsx", true, `export const A = () => <span className="text-[10px] text-gray-400">v1.2</span>;`],
    [".tsx", true, "export const A = () => <span style={{ fontSize: 11 }}>v1.2</span>;"],
    [".tsx", true, `export const A = () => <span style={{ fontSize: "0.65rem" }}>v1.2</span>;`],
    [".tsx", true, `const styles = StyleSheet.create({ badge: { fontSize: 9, color: "#fff" } });
return <Text style={styles.badge} />;`],
    [".css", true, "small { font-size: .625rem }"],
    [".css", true, ".x { font: 700 10px/1 sans-serif; }"],
    [".css", false, ".x { font-size: 0.9em; }"],
    [".css", false, "/* font-size: 9px */ .x { font-size: 14px }"],
    [".tsx", true, `export const A = () => <p className="text-[0.7rem]">x</p>;`],
    [".tsx", true, `export const A = () => <p className="text-[11px]/4">x</p>;`],
    [".tsx", true, `export const A = () => <p className="md:text-[10px]">x</p>;`],
    [".vue", true, `<template><p :style="{ fontSize: '10px' }">x</p></template>`],
    [".vue", true, `<template><p>x</p></template><style lang="scss" scoped>.a { .b { font-size: 10px; } }</style>`],
    [".html", true, `<p style="font-size:10px">x</p>`],
    [".scss", false, `// font-size: 9px;
.a { font-size: 14px; }`],
    [".less", true, ".a { .b { font-size: 9px } }"],
  ],
  "link-without-href": [
    [".tsx", true, "export const A = () => <a onClick={() => logout()}>Log out</a>;"],
    [".tsx", true, `export const A = () => <a href="#" onClick={(e) => { e.preventDefault(); logout(); }}>Log out</a>;`],
    [".tsx", false, "export const A = () => <a href={url} onClick={track}>Docs</a>;"],
    [".vue", true, `<template><a @click.prevent="open = true">More</a></template>`],
    [".html", true, `<a href="javascript:void(0)" onclick="x()">More</a>`],
    [".html", false, `<a routerLink="/x" (click)="track()">More</a>`],
    [".tsx", true, `export const A = () => <Link href="#">Terms</Link>;`],
    [".tsx", false, `export const A = () => <a href="#pricing">Pricing</a>;`],
    [".tsx", false, `export const A = () => <Link href="/x" passHref legacyBehavior><a onClick={t}>x</a></Link>;`],
    [".html", false, `<a name="top"></a>`],
  ],
  "data-without-loading-state": [
    [".tsx", true, `const [items, setItems] = useState([]);
useEffect(() => { fetch("/api/items").then(r => r.json()).then(setItems); }, []);
return <ul>{items.map(i => <li key={i.id}>{i.name}</li>)}</ul>;`],
    [".vue", true, `<script setup lang="ts">
const { data: posts } = await useFetch('/api/posts')
</script>
<template><article v-for="p in posts" :key="p.id">{{ p.title }}</article></template>`],
    [".tsx", true, `const [users, setUsers] = useState<User[]>([]);
useEffect(() => { async function load() { const res = await fetch("/api/users"); setUsers(await res.json()); } load(); }, []);
return <Table rows={users} />;`],
    [".tsx", true, `const { data: users } = useQuery({ queryKey: ["users"], queryFn: fetchUsers });
return <Table rows={users ?? []} />;`],
    [".tsx", true, `const { data: users } = api.users.list.useQuery();
return <Table rows={users ?? []} />;`],
  ],
  "data-without-error-state": [
    [".tsx", true, `const [items, setItems] = useState([]);
useEffect(() => { fetch("/api/items").then(r => r.json()).then(setItems); }, []);
return <ul>{items.map(i => <li key={i.id}>{i.name}</li>)}</ul>;`],
    [".tsx", true, `const { data, isLoading } = useQuery({ queryKey: ["x"], queryFn: getX });
if (isLoading) return <Spinner />;
return <p>{data.name}</p>;`],
    [".tsx", false, `const { data, error, isLoading } = useSWR("/api/x", fetcher);
if (error) return <Failed />;
if (isLoading) return <Spinner />;
return <p>{data.name}</p>;`],
    [".tsx", true, `const { data: users, isPending } = api.users.list.useQuery();
if (isPending) return <Skeleton />;
return <Table rows={users ?? []} />;`],
    [".tsx", true, `const [loading, setLoading] = useState(true);
const load = async () => { try { const r = await fetch("/x"); setX(await r.json()); } catch (e) { console.error(e); } finally { setLoading(false); } };
return <p>{x}</p>;`],
    [".tsx", false, `const [loading, setLoading] = useState(true);
const load = async () => { try { const r = await fetch("/x"); setX(await r.json()); } catch { toast.error("Could not load"); } finally { setLoading(false); } };
return <p>{x}</p>;`],
    [".tsx", false, `import { ErrorBoundary } from "react-error-boundary";
const { data } = useSuspenseQuery({ queryKey: ["x"], queryFn: f });
return <p>{data}</p>;`],
  ],
  "list-without-empty-state": [
    [".tsx", true, `const [items, setItems] = useState([]);
useEffect(() => { fetch("/api/items").then(r => r.json()).then(setItems); }, []);
return <ul>{items.map(i => <li key={i.id}>{i.name}</li>)}</ul>;`],
    [".vue", true, `<script setup lang="ts">
const { data: posts } = await useFetch('/api/posts')
</script>
<template><article v-for="p in posts" :key="p.id">{{ p.title }}</article></template>`],
    [".svelte", true, `<script>export let orders;</script>
<ul>{#each orders as o}<li>{o.id}</li>{/each}</ul>`],
    [".svelte", false, `<script>export let orders;</script>
<ul>{#each orders as o}<li>{o.id}</li>{:else}<li>No orders yet</li>{/each}</ul>`],
    [".tsx", false, `const NAV = [{ href: "/", label: "Home" }];
return <nav>{NAV.map(n => <a key={n.href} href={n.href}>{n.label}</a>)}</nav>;`],
    [".tsx", false, `const steps = ["Cart", "Pay"];
return <ol>{steps.map(n => <li key={n}>{n}</li>)}</ol>;`],
    [".tsx", true, "return <ul>{invoices?.map((inv) => <li key={inv.id}>{inv.total}</li>)}</ul>;"],
    [".tsx", false, "return <ul>{invoices.length > 0 ? invoices.map((inv) => <li key={inv.id}>{inv.total}</li>) : <p>Nothing here</p>}</ul>;"],
    [".tsx", true, `const { data } = useSWR("/api/projects", fetcher);
return <div className="grid">{data?.projects.map((p) => (<ProjectCard key={p.id} project={p} />))}</div>;`],
    [".tsx", true, `type Props = { orders: Order[] };
export function Orders({ orders }: Props) { return <tbody>{orders.map((o) => (<tr key={o.id}><td>{o.id}</td></tr>))}</tbody>; }`],
    [".tsx", true, `const [q, setQ] = useState("");
const filtered = users.filter((u) => u.name.includes(q));
return <><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="x" /><ul>{filtered.map((u) => <li key={u.id}>{u.name}</li>)}</ul></>;`],
    [".tsx", true, `const [items, setItems] = useState<Item[]>([]);
return <ul>{items.filter((i) => i.done).sort((a, b) => a.n - b.n).map((i) => { return <li key={i.id}>{i.name}</li>; })}</ul>;`],
    [".tsx", false, `return <p>{words.map((w) => w.toUpperCase()).join(" ")}</p>;`],
  ],
  "rn-pressable-no-label": [
    [".tsx", true, `import { TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
export const A = () => <TouchableOpacity onPress={() => nav.goBack()}><Ionicons name="arrow-back" size={24} /></TouchableOpacity>;`],
    [".tsx", false, `import { TouchableOpacity, Text } from "react-native";
export const A = () => <TouchableOpacity onPress={() => nav.goBack()}><Text style={s.t}>Back</Text></TouchableOpacity>;`],
    [".tsx", true, `import { Pressable, Image } from "react-native";
export const A = () => <Pressable onPress={open}><Image source={{ uri }} style={s.img} /></Pressable>;`],
    [".tsx", false, `import { Pressable, Text } from "react-native";
export const A = () => <Pressable onPress={open}>{({ pressed }) => <Text style={{ opacity: pressed ? 0.5 : 1 }}>Open</Text>}</Pressable>;`],
    [".tsx", true, `import {
  Pressable,
  View,
} from 'react-native'
import { Feather } from '@expo/vector-icons'
export const A = () => <Pressable hitSlop={8} onPress={open}>{({ pressed }) => (<View><Feather name="x" /></View>)}</Pressable>;`],
  ],
  "swiftui-icon-button-no-label": [
    [".swift", true, `struct A: View { var body: some View {
  Button(action: { dismiss() }) {
    Image(systemName: "xmark.circle.fill")
      .font(.title2)
      .foregroundStyle(.secondary)
  }
}}`],
    [".swift", true, `Button { isOpen.toggle() } label: {
  Image(systemName: isOpen ? "chevron.up" : "chevron.down")
    .padding(8)
}
.buttonStyle(.plain)`],
    [".swift", false, `Button { add() } label: { Label("Add", systemImage: "plus") }`],
    [".swift", false, `Button("Add", systemImage: "plus") { add() }`],
    [".swift", false, `Button { add() } label: { Image(systemName: "plus").accessibilityLabel(Text("Add")) }`],
    [".swift", false, `Button { add() } label: { HStack { Image(systemName: "plus"); Text("Add") } }`],
    [".swift", true, `Button { add() } label: {
  ZStack {
    Circle().fill(.blue)
    Image(systemName: "plus")
  }.frame(width: 56, height: 56)
}`],
    [".swift", true, `NavigationLink(destination: SettingsView()) { Image(systemName: "gear") }`],
    [".swift", true, `NavigationLink { SettingsView() } label: { Image(systemName: "gear") }`],
    [".swift", true, `Menu { Button("Edit") { } } label: { Image(systemName: "ellipsis.circle") }`],
    [".swift", true, `Button(role: .destructive) { delete() } label: { Image(systemName: "trash") }`],
    [".swift", true, `Button(action: delete, label: { Image(systemName: "trash") })`],
    [".swift", true, `.toolbar { ToolbarItem(placement: .topBarTrailing) { Button(action: viewModel.share) { Image(systemName: "square.and.arrow.up") } } }`],
    [".swift", false, `// Button { x() } label: { Image(systemName: "x") }
let s = "Button { x() } label: { Image(systemName: \\"x\\") }"`],
  ],
  "swiftui-fixed-font-size": [
    [".swift", true, `Text("Hi").font(.system(size: 14, weight: .bold))`],
    [".swift", true, `Text("Hi").font(Font.system(size: 14))`],
    [".swift", false, `Text("Hi").font(.custom("Inter", size: 14, relativeTo: .body))`],
    [".swift", false, `Text("Hi").font(.system(.body, design: .rounded))`],
    [".swift", false, `@ScaledMetric var size = 14.0
Text("Hi").font(.system(size: size))`],
  ],
  "swiftui-tap-gesture-on-view": [
    [".swift", true, `HStack { Text(item.name); Spacer() }
  .contentShape(Rectangle())
  .onTapGesture { selected = item }`],
    [".swift", true, `Image("cover").onTapGesture(perform: open)`],
    [".swift", false, "Text(x).onTapGesture { open() }.accessibilityAddTraits(.isButton)"],
    [".swift", false, "Text(x).onTapGesture { open() }.accessibilityElement(children: .combine).accessibilityAddTraits([.isButton, .isHeader])"],
  ],
  "swiftui-small-target": [
    [".swift", true, `Button { x() } label: { Image(systemName: "plus").frame(width: 30, height: 30) }.accessibilityLabel("Add")`],
    [".swift", false, `Button { x() } label: { Image(systemName: "plus").frame(width: 20, height: 20).padding(12) }.accessibilityLabel("Add")`],
    [".swift", false, `Image("avatar").frame(width: 24, height: 24)`],
  ],
  "compose-icon-no-description": [
    [".kt", true, `@Composable
fun Bar(onBack: () -> Unit) {
    IconButton(
        onClick = onBack,
        modifier = Modifier.padding(4.dp),
    ) {
        Icon(
            imageVector = Icons.AutoMirrored.Filled.ArrowBack,
            contentDescription = null,
        )
    }
}`],
    [".kt", true, "IconButton(onClick = onBack) { Icon(Icons.Default.ArrowBack, null) }"],
    [".kt", false, "IconButton(onClick = onBack) { Icon(Icons.Default.ArrowBack, contentDescription = stringResource(R.string.back)) }"],
    [".kt", false, `Button(onClick = save) { Icon(Icons.Default.Save, contentDescription = null); Spacer(Modifier.width(8.dp)); Text("Save") }`],
    [".kt", false, "Icon(Icons.Default.Star, contentDescription = null, tint = Color.Yellow)"],
    [".kt", true, "Icon(painterResource(R.drawable.x), contentDescription = null, modifier = Modifier.size(24.dp).clickable { onClose() })"],
    [".kt", true, "FloatingActionButton(onClick = { add() }) { Icon(Icons.Filled.Add, contentDescription = null) }"],
    [".kt", false, `IconButton(onClick = onBack, modifier = Modifier.semantics { contentDescription = "Back" }) { Icon(Icons.Default.ArrowBack, contentDescription = null) }`],
    [".kt", true, "IconButton(onClick = onBack) { if (open) { Icon(Icons.Default.Up, contentDescription = null) } else { Icon(Icons.Default.Down, contentDescription = null) } }"],
    [".kt", false, `NavigationBarItem(selected = s, onClick = {}, icon = { Icon(Icons.Default.Home, contentDescription = null) }, label = { Text("Home") })`],
  ],
  "compose-small-target": [
    [".kt", true, `IconButton(onClick = { x() }, modifier = Modifier.size(32.dp)) { Icon(Icons.Default.Close, "Close") }`],
    [".kt", true, "Box(modifier = Modifier.clickable { x() }.size(24.dp))"],
    [".kt", false, "Icon(Icons.Default.Star, null, modifier = Modifier.size(16.dp))"],
  ],
  "compose-clickable-no-role": [
    [".kt", true, `Row(modifier = modifier
    .fillMaxWidth()
    .clickable(onClick = onOpen)
    .padding(16.dp)) { Text(t) }`],
    [".kt", false, `Row(Modifier.clickable(onClickLabel = "Open", role = Role.Button) { open() }) {}`],
    [".kt", false, "Modifier.clickable { open() }.semantics { role = Role.Button }"],
  ],
  "flutter-gesture-no-semantics": [
    [".dart", true, `return InkWell(
  borderRadius: BorderRadius.circular(8),
  onTap: () {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => DetailPage(item: item)));
  },
  child: Padding(padding: const EdgeInsets.all(8), child: Icon(Icons.info)),
);`],
    [".dart", false, "GestureDetector(onPanUpdate: (d) => move(d), child: x)"],
    [".dart", false, `// GestureDetector(onTap: x)
final s = 'InkWell(onTap: x)';`],
    [".dart", false, "GestureDetector(onTap: open, child: Icon(Icons.close, semanticLabel: 'Close'))"],
    [".dart", true, "InkWell(onTap: enabled ? _open : null, child: Icon(Icons.close))"],
  ],
  "flutter-iconbutton-no-tooltip": [
    [".dart", true, "IconButton.filled(onPressed: () {}, icon: const Icon(Icons.add))"],
    [".dart", true, `IconButton(
  icon: const Icon(Icons.delete_outline),
  onPressed: () => _delete(context),
)`],
    [".dart", false, "IconButton(icon: const Icon(Icons.x, semanticLabel: 'Close'), onPressed: f)"],
    [".dart", false, "IconButton(icon: Icon(Icons.add), tooltip: AppLocalizations.of(context)!.add, onPressed: f)"],
  ],
};
