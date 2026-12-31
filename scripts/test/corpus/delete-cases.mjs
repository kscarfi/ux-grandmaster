// Cases for destructive-without-confirm: components that ask in place, without a dialog element,
// and components that look the same and do not ask. They were written after reading the rule, so
// they are a regression test and say nothing about code that the rule has not seen.
// Each case: [what it shows, kind of file, code].

/** A row with a delete that only has a busy flag. `head` stands in front of it, `jsx` is what the row shows. */
const row = (head, jsx) => `export function NoteRow({ note, can, onCancel }) {
  const [isDeleting, setIsDeleting] = useState(false);
  ${head}
  async function handleDelete() {
    setIsDeleting(true);
    await fetch(\`/api/notes/\${note.id}\`, { method: "DELETE" });
    setIsDeleting(false);
  }
  return (<li><span>{note.title}</span>${jsx}</li>);
}`;
const flag = "const [armed, setArmed] = useState(false);";
const typed = 'const [typed, setTyped] = useState("");\n  const matches = typed === note.title;';
const field = "<input value={typed} onChange={(e) => setTyped(e.target.value)} />";

/** The second step of a question, with a state of this name. */
const twoSteps = (state, label = "Yes, delete") => {
  const set = `set${state[0].toUpperCase()}${state.slice(1)}`;
  return row(`const [${state}, ${set}] = useState(false);`, `{${state} ? (
    <div>
      <button onClick={handleDelete} disabled={isDeleting}>${label}</button>
      <button onClick={() => ${set}(false)}>Cancel</button>
    </div>
  ) : (
    <button onClick={() => ${set}(true)}>Delete</button>
  )}`);
};

/** A form in which something has to be typed or ticked first. */
const form = (body, jsx) => `export function DeleteNote({ note, reload }) {
  const [typed, setTyped] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState("");
  const handleDelete = async () => { ${body} await fetch(\`/api/notes/\${note.id}\`, { method: "DELETE" }); reload(); };
  return (<section><h2>Notes</h2>${jsx}</section>);
}`;

/** A button that calls handleDelete, which does this. */
const button = (body) => `export function NoteRow({ note }) {
  const handleDelete = async () => { ${body} };
  return <button onClick={handleDelete}>Delete</button>;
}`;
/** The same in a list, with the note as an argument. */
const opener = (body) => `export function Notes({ notes }) {
  const handleDelete = (note) => { ${body} };
  return <ul>{notes.map((note) => <li key={note.id}><Button onClick={() => handleDelete(note)}>Delete</Button></li>)}</ul>;
}`;
const vue = (template) => `<script setup>
const armed = ref(false)
const typed = ref('')
async function handleDelete() { await $fetch('/api/notes/1', { method: 'DELETE' }) }
</script>
<template><li>${template}</li></template>`;
const svelte = (markup) => `<script>
  let armed = $state(false);
  let typed = $state('');
  async function handleDelete() { await fetch('/api/notes/1', { method: 'DELETE' }); }
</script>
${markup}`;

export const ASKS_IN_PLACE = [
  // The name of the state does not matter.
  ...["showConfirm", "confirmOpen", "confirming", "isConfirming", "showDeleteConfirm", "deleteConfirm", "asking", "armed", "stepTwo", "x"].map((name) => [`a state called ${name}`, ".tsx", twoSteps(name)]),
  ...["Confirm", "Yes", "OK", "Really delete?"].map((label) => [`the second button says ${label}`, ".tsx", twoSteps("armed", label)]),

  ["the question has no Cancel", ".tsx", row(flag, "<button onClick={() => setArmed(true)}>Delete</button>{armed && <button onClick={handleDelete}>OK</button>}")],
  ["the first step stands in front", ".tsx", row(flag, "{!armed ? (<button onClick={() => setArmed(true)}>Delete</button>) : (<button onClick={handleDelete}>OK</button>)}")],
  ["the first step is an icon", ".tsx", row(flag, '{!armed ? (<button aria-label="x" onClick={() => setArmed(true)}><Trash2 /></button>) : (<button onClick={handleDelete}>OK</button>)}')],
  ["a function sets the state", ".tsx", row(`${flag} const ask = () => { setArmed(true); };`, "{armed ? <button onClick={handleDelete}>OK</button> : <button onClick={ask}>Delete</button>}")],
  ["a constant holds the condition", ".tsx", row("const [askId, setAskId] = useState(null); const mine = askId === note.id;", "{mine ? <button onClick={handleDelete}>OK</button> : <button onClick={() => setAskId(note.id)}>Delete</button>}")],
  ["the state is a text", ".tsx", row('const [step, setStep] = useState("idle");', '{step === "ask" ? <button onClick={handleDelete}>Go</button> : <button onClick={() => setStep("ask")}>Delete</button>}')],
  ["the first step returns early", ".tsx", `export function A({ id }) {
  ${flag}
  if (!armed) return <button onClick={() => setArmed(true)}>Delete</button>;
  return <div><button onClick={() => archive(id)}>Archive</button><button onClick={() => deleteNote(id)}>Go</button></div>;
}`],
  ["the question returns early", ".tsx", `export function A({ id }) {
  ${flag}
  if (armed) {
    return <div><button onClick={() => deleteNote(id)}>Go</button><button onClick={() => archive(id)}>Archive</button></div>;
  }
  return <button onClick={() => setArmed(true)}>Delete</button>;
}`],
  ["the first step returns early from a block", ".tsx", `export function A({ id }) {
  ${flag}
  if (!armed) {
    return <button onClick={() => setArmed(true)}>Delete</button>;
  }
  return <div><button onClick={() => archive(id)}>Archive</button><button onClick={() => deleteNote(id)}>Go</button></div>;
}`],
  ["the state comes from the parent", ".tsx", "export const A = ({ id, confirming, onAsk }) => confirming ? <button onClick={() => deleteNote(id)}>Go</button> : <button onClick={() => onAsk(true)}>Delete</button>;"],
  ["a history to clear", ".tsx", `export function A() {
  ${flag}
  return armed ? <button onClick={() => clearHistory()}>Go</button> : <button onClick={() => setArmed(true)}>Clear history</button>;
}`],
  ["a list keeps the id", ".tsx", `export function A({ notes }) {
  const [askId, setAskId] = useState(null);
  return <ul>{notes.map((n) => <li key={n.id}>{askId === n.id ? <button onClick={() => deleteNote(n.id)}>Go</button> : <button onClick={() => setAskId(n.id)}>Delete</button>}</li>)}</ul>;
}`],
  ["the labels are in German", ".tsx", row(flag, "{armed ? <button onClick={handleDelete}>Ja, löschen</button> : <button onClick={() => setArmed(true)}>Löschen</button>}")],
  ["an element around it opens", ".tsx", row(flag, "<button onClick={() => setArmed(true)}>Delete</button><Collapse in={armed}><button onClick={handleDelete}>Go</button></Collapse>")],
  ["a menu item starts the question", ".tsx", row(flag, "<Menu><MenuItem onSelect={() => setArmed(true)}>Delete</MenuItem></Menu>{armed && <Card><Button onClick={handleDelete}>Go</Button></Card>}")],
  ["a class component", ".jsx", `class A extends React.Component {
  handleDelete = async () => { await fetch("/x", { method: "DELETE" }); };
  render() {
    return this.state.asking ? <button onClick={this.handleDelete}>Go</button> : <button onClick={() => this.setState({ asking: true })}>Delete</button>;
  }
}`],
  ["Vue with v-else", ".vue", vue('<button v-if="!armed" @click="armed = true">Delete</button><button v-else @click="handleDelete">Go</button>')],
  ["Vue with a template tag", ".vue", vue('<template v-if="armed"><button @click="handleDelete">Go</button><button @click="other">Other</button></template><button v-else @click="armed = true">Delete</button>')],
  ["Vue with methods", ".vue", `<script>
export default { data: () => ({ armed: false }), methods: { ask() { this.armed = true }, async remove() { await axios.delete('/x') } } }
</script>
<template><li><button v-if="armed" @click="remove">Go</button><button v-else @click="ask">Delete</button></li></template>`],
  ["Svelte with :else", ".svelte", svelte("{#if !armed}<button onclick={() => (armed = true)}>Delete</button>{:else}<button onclick={handleDelete}>Go</button>{/if}")],
  ["Angular with @if", ".html", '@if (armed) {<button (click)="deleteNote(note)">Go</button>} @else {<button (click)="armed = true">Delete</button>}'],
  ["Svelte with :else if", ".svelte", svelte("{#if busy}<Spinner />{:else if armed}<button onclick={handleDelete}>Go</button>{:else}<button onclick={() => (armed = true)}>Delete</button>{/if}")],
  ["Angular with @else", ".html", '@if (!armed) {<button (click)="armed = true">Delete</button>} @else {<button (click)="deleteNote(note)">Go</button>}'],
  ["Angular with a signal in a list", ".html", '@for (note of notes(); track note.id) {<li>@if (askId() === note.id) {<button (click)="deleteNote(note)">Go</button>} @else {<button (click)="askId.set(note.id)">Delete</button>}</li>} @empty {<p>No notes</p>}'],
  ["Angular with *ngIf", ".html", '<li><button *ngIf="!armed" (click)="armed = true">Delete</button><button *ngIf="armed" (click)="deleteNote(note)">Go</button></li>'],
  ["Angular with an inline template", ".ts", '@Component({ template: `@if (armed) {<button (click)="deleteNote()">Go</button>} @else {<button (click)="armed = true">Delete</button>}` })\nclass A { armed = false; deleteNote() { this.http.delete("/x").subscribe(); } }'],

  // The first click only arms the button.
  ["if, and a return", ".tsx", button("if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return; } setIsDeleting(true); await deleteNote(note.id);")],
  ["a return on one line", ".tsx", button("if (!armed) return setArmed(true); await deleteNote(note.id);")],
  ["if and else", ".tsx", button("if (armed) { await deleteNote(note.id); } else { setArmed(true); }")],
  ["an id", ".tsx", button("if (askId !== note.id) { setAskId(note.id); return; } await deleteNote(note.id);")],
  ["a ref", ".tsx", button("if (!armed.current) { armed.current = true; return; } await deleteNote(note.id);")],
  ["if and else without braces", ".tsx", button("if (armed) deleteNote(note.id); else setArmed(true);")],
  ["if and else without braces, the state first", ".tsx", button("if (!armed) setArmed(true); else await deleteNote(note.id);")],
  ["if and else without braces, over lines", ".tsx", button("\n    if (armed)\n      deleteNote(note.id);\n    else\n      setArmed(true);\n  ")],
  ["a condition in the attribute", ".tsx", "export const A = () => <button onClick={() => (armed ? deleteNote(id) : setArmed(true))}>Delete</button>;"],

  // A name to type, or a box to tick.
  ["a typed name", ".tsx", row(typed, `${field}<button disabled={typed !== note.title || isDeleting} onClick={handleDelete}>Delete</button>`)],
  ["a typed word", ".tsx", row(typed, `${field}<button disabled={typed.trim().toUpperCase() !== "DELETE"} onClick={handleDelete}>Delete</button>`)],
  ["a typed name in a constant", ".tsx", row(typed, `${field}<button disabled={!matches} onClick={handleDelete}>Delete</button>`)],
  ["a typed name in Vue", ".vue", vue('<input v-model="typed"><button :disabled="typed !== project.name" @click="handleDelete">Delete</button>')],
  ["a typed name in Svelte", ".svelte", svelte("<input bind:value={typed}><button disabled={typed !== project.name} onclick={handleDelete}>Delete</button>")],
  ["a box to tick", ".tsx", row("const [sure, setSure] = useState(false);", '<label><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /> It goes away.</label><button disabled={!sure || isDeleting} onClick={handleDelete}>Delete</button>')],

  ["a typed name that the handler checks", ".tsx", form('if (typed !== note.title) { setProblem("This is not the title."); return; }', `${field}<button onClick={handleDelete}>Delete</button>`)],
  ["a typed name that the handler checks, without a word", ".tsx", form("if (typed !== note.title) return;", `${field}<button onClick={() => handleDelete()}>Delete</button>`)],
  ["a typed word that the handler checks", ".tsx", form('if (typed !== "DELETE") { toast.error("Type DELETE first."); return; }', `${field}<button onClick={handleDelete}>Delete</button>`)],
  ["a typed name in an input without a value", ".tsx", form("", "<input onChange={(e) => setTyped(e.target.value)} /><button disabled={typed !== note.title} onClick={handleDelete}>Delete</button>")],
  ["a typed name in React Native", ".tsx", form("", "<TextInput onChangeText={setTyped} /><Pressable disabled={typed !== note.title} onPress={handleDelete}><Text>Delete</Text></Pressable>")],
  ["a typed name in react-hook-form", ".tsx", 'export function A({ team }) { const { register, watch } = useForm(); const typed = watch("name"); const handleDelete = () => deleteTeam(team.id);\n  return <form><input {...register("name")} /><button disabled={typed !== team.name} onClick={handleDelete}>Delete</button></form>; }'],
  ["a password", ".tsx", form("", '<input type="password" value={typed} onChange={(e) => setTyped(e.target.value)} /><button disabled={!typed} onClick={handleDelete}>Delete</button>')],
  ["a password with a length", ".tsx", form("", '<input type="password" onChange={(e) => setTyped(e.target.value)} /><button disabled={typed.length < 8} onClick={handleDelete}>Delete</button>')],
  ["a box without a checked value", ".tsx", form("", '<input type="checkbox" onChange={(e) => setAgreed(e.target.checked)} /><button disabled={!agreed} onClick={handleDelete}>Delete</button>')],
  ["a box of a component", ".tsx", form("", "<Checkbox onCheckedChange={(on) => setAgreed(on === true)} /><button disabled={agreed === false} onClick={handleDelete}>Delete</button>")],
  ["a box that the handler checks", ".tsx", form('if (!agreed) { setProblem("Tick the box first."); return; }', '<input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /><button onClick={handleDelete}>Delete</button>')],
  ["a box that shows the button", ".tsx", form("", '<input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />{agreed && <button onClick={handleDelete}>Delete</button>}')],

  // It takes something out of a draft, or is one way of a toggle.
  ["a toggle", ".vue", "<script setup>\nfunction toggle(name) { isAdded(name) ? remove(name) : append(name) }\n</script>\n<template><button @click=\"toggle(item)\">{{ item }}</button></template>"],
  ["a question when there is something to lose", ".tsx", "export const A = ({ post, prompt }) => <Button onPress={() => { if (!isEmpty(post)) { prompt.open(); } else { removePost(post.id); } }}>Delete post</Button>;"],
  ["a state that is taken back", ".tsx", "export function A() { const [embed, setEmbed] = useState(); const onRemove = () => { setEmbed(undefined); };\n  return <Button label=\"Remove embed\" onPress={onRemove} />; }"],
  ["an option of a poll that is not sent", ".vue", "<script setup>\nfunction deleteOption(index) { draft.options = draft.options.slice() }\n</script>\n<template><button @click=\"deleteOption(index)\">x</button></template>"],

  // A hook, a reducer or another component asks.
  ...["requestDelete(note);", 'dispatch({ type: "OPEN_DELETE", note });', 'send({ type: "DELETE_REQUESTED", note });', "deleteToggle.on();"].map((body) => [`the handler calls ${body}`, ".tsx", opener(body)]),
  ...["<p-confirmdialog />", "<p-confirmPopup />", "<app-confirm-dialog />", "<app-delete-dialog />"].map((tag) => [`Angular with ${tag}`, ".html", `${tag}<button (click)="deleteNote(note)">Delete</button>`]),

  // The question, or its Cancel button, stands next to the button.
  ...["Delete {note.title}?", "Delete <strong>{note.title}</strong>?", "Remove <b>{note.title}</b> from\n   the team?", "{`Delete ${note.title}?`}", '{t("Delete this note?")}', "Delete &ldquo;{note.title}&rdquo;?", "Delete the file “a.png”?"].map((text) => [
    `the question ${text}`, ".tsx", row("", `<p>${text}</p><button onClick={() => archive(note)}>Archive</button><button onClick={handleDelete}>Go</button>`),
  ]),
  ["the question right in front of the button", ".tsx", "export const A = ({ note }) => <div>Delete {note.title}? <button onClick={() => archive(note)}>Archive</button><button onClick={() => deleteNote(note.id)}>Go</button></div>;"],
  ["the question in Vue", ".vue", vue('<p>Delete {{ note.title }}?</p><button @click="handleDelete">Go</button>')],
  ["the question on the button", ".tsx", row("", '<button onClick={handleDelete}>{x ? "Really delete?" : "Delete"}</button>')],
  ["the question in an attribute", ".tsx", row("", "<Text label={`Delete ${note.title}?`} /><button onClick={handleDelete}>Go</button>")],
  ["only Delete and Cancel", ".tsx", row("", "<div><button onClick={onCancel}>Cancel</button><button onClick={handleDelete}>Delete</button></div>")],
  ["only Delete and a Cancel link", ".tsx", row("", '<div><Link href="/notes">Cancel</Link><Button onClick={handleDelete}>Delete</Button></div>')],
  ["only Delete and Cancel, translated", ".tsx", row("", '<div><Button onClick={onCancel}>{t("common.cancel")}</Button><Button onClick={handleDelete}>{t("common.delete")}</Button></div>')],

  // The handler is called delete and only opens the question.
  ...["disclosure.onOpen();", "setSelected(note); deleteDisclosure.onOpen();", "setSelected(note); toggle();", "router.push(`/notes/${note.id}/delete`);", "navigation.navigate('DeleteNote', { id: note.id });", "setView('delete');", "setActiveAction('delete');", "setAction({ type: 'delete', note });", "setWarning(true);"].map((body) => [`a handler with ${body}`, ".tsx", opener(body)]),
];

export const DOES_NOT_ASK = [
  ["a menu named after its contents", ".tsx", row("const [open, setOpen] = useState(false);", '<button aria-label="Edit or delete note" onClick={() => setOpen(!open)}><Dots /></button>{open && <ul><li><button onClick={edit}>Edit</button></li><li><button onClick={handleDelete}>Delete</button></li></ul>}')],
  ["a box that says the row is done", ".tsx", form("", '<input type="checkbox" checked={note.done} onChange={(e) => setDone(e.target.checked)} />{note.done && <button onClick={handleDelete}>Delete</button>}')],
  ["a box that selects the row", ".tsx", form("", '<input type="checkbox" checked={selected} onChange={(e) => setSelected(e.target.checked)} />{selected && <button onClick={handleDelete}>Delete</button>}')],
  ["a search field next to it", ".tsx", form('if (typed === "") setProblem("");', "<input value={typed} onChange={(e) => setTyped(e.target.value)} /><button onClick={handleDelete}>Delete</button>")],
  ["a guard against a second click", ".tsx", button("if (busy) return; setBusy(true); await deleteNote(note.id);")],
  ["it deletes in both ways", ".tsx", button("if (note.shared) { await deleteShared(note.id); await deleteNote(note.id); } else { await deleteNote(note.id); }")],
  ["a real request with a similar name", ".tsx", button("await apiDelete(note.url);")],
  ["a busy flag", ".tsx", row("", '<button onClick={handleDelete} disabled={isDeleting}>{isDeleting ? "Deleting..." : "Delete"}</button>')],
  ["a busy flag and a spinner", ".tsx", row("", "{isDeleting ? <Spinner /> : <button onClick={handleDelete}>Delete</button>}")],
  ["two buttons with one busy flag", ".tsx", row("", "<button onClick={handleDelete} disabled={isDeleting}>Delete</button><button onClick={handleDelete} disabled={isDeleting}><Trash2 /> Delete</button>")],
  ["a busy flag that stops a second click", ".tsx", button("if (isDeleting) return; setIsDeleting(true); await deleteNote(note.id); setIsDeleting(false);")],
  ["a busy flag around the delete", ".tsx", button("if (!isDeleting) { setIsDeleting(true); await deleteNote(note.id); setIsDeleting(false); }")],
  ["the busy flag of another button", ".tsx", row("const [saving, setSaving] = useState(false); const save = async () => { setSaving(true); await put(); setSaving(false); };", "<button onClick={save}>Save</button><button disabled={saving} onClick={handleDelete}>Delete</button>")],
  ["the busy flag of another delete", ".tsx", row("const [busy, setBusy] = useState(false); const empty = async () => { setBusy(true); await run(); setBusy(false); };", "<button onClick={empty}>Delete all</button><button disabled={busy} onClick={handleDelete}>Delete</button>")],
  ["a busy flag and work that is not known", ".tsx", button("setLoading(true); await mutate(note.id); setLoading(false);")],
  ["a hover state of the button", ".tsx", row("const [hover, setHover] = useState(false);", '<button className={hover ? "red" : ""} onMouseEnter={() => setHover(true)} onClick={handleDelete}>Delete</button>')],
  ["a hover state of the row", ".tsx", row("const [hover, setHover] = useState(false);", '<div title="Point here to delete" onMouseEnter={() => setHover(true)}>{hover && <button onClick={handleDelete}>Delete</button>}</div>')],
  ["a way to the login", ".tsx", button("if (!user) { router.push('/login'); return; } await deleteNote(note.id);")],
  ["a way to a page after the delete", ".tsx", button("await fetch(url, { method: 'DELETE' }); router.push('/notes');")],
  ["a list in the state", ".tsx", button("setNotes(notes.filter((n) => n.id !== note.id));")],
  ["a menu", ".tsx", row("const [open, setOpen] = useState(false);", '<button aria-label="Actions" onClick={() => setOpen(!open)}>...</button>{open && (<ul><li><button onClick={handleDelete}>Delete</button></li></ul>)}')],
  ["a menu with another button in it", ".tsx", row("const [open, setOpen] = useState(false);", "<Menu onOpen={() => setOpen(true)}><button onClick={() => removeTag(note.tag)}>Remove the tag</button></Menu>{open && <button onClick={handleDelete}>Delete</button>}")],
  ["a tab", ".tsx", row('const [tab, setTab] = useState("all");', '<button onClick={() => setTab("all")}>All notes</button>{tab === "all" && <button onClick={handleDelete}>Delete all notes</button>}')],
  ["a status to choose", ".tsx", row("", '<TextField select value={status} onChange={change} />{status === "done" && <button onClick={handleDelete}>Delete</button>}')],
  ["a component with Dialog in its name", ".tsx", "export function GroupsDialog({ id }) { return <li><button onClick={() => deleteGroup(id)}>Delete</button></li>; }"],
  ["a form to edit", ".tsx", row("const [editing, setEditing] = useState(false);", "{editing ? (<form><input value={v} /><button onClick={() => setEditing(false)}>Cancel</button><button onClick={handleDelete}>Delete</button></form>) : (<button onClick={() => setEditing(true)}>Edit</button>)}")],
  ["Save, Cancel and Delete", ".tsx", row("", '<div><button type="submit">Save changes</button><button onClick={onCancel}>Cancel</button><button onClick={handleDelete}>Delete</button></div>')],
  ["a Cancel for something else", ".tsx", row("", "<div><button onClick={() => stop()}>Cancel subscription</button><button onClick={handleDelete}>Delete account</button></div>")],
  ["a field that must not be empty", ".tsx", row(typed, `${field}<button disabled={typed === "" || isDeleting} onClick={handleDelete}>Delete</button>`)],
  ["a selection", ".tsx", `export function A() {
  const [selected, setSelected] = useState([]);
  return selected.length > 0 && <div><button onClick={() => setSelected([])}>Clear selection</button><button onClick={() => deleteNotes(selected)}>Delete</button></div>;
}`],
  ["a view of deleted notes", ".tsx", `export function A({ notes }) {
  const [view, setView] = useState("all");
  return <main><button onClick={() => setView("trash")}>Trash</button>{view === "trash" && <button onClick={() => deleteNote(notes[0].id)}>Delete forever</button>}</main>;
}`],
  ["a button that takes notes out of a list", ".tsx", `export function A() {
  const [notes, setNotes] = useState([]);
  return <main><button onClick={() => setNotes(initial)}>Reset</button>{notes.length > 0 && <button onClick={() => deleteAll()}>Delete all</button>}</main>;
}`],

  // A permission is no question.
  ["a permission, with a condition", ".tsx", row("", "{can.delete ? (<button onClick={handleDelete}>Delete</button>) : null}")],
  ["a permission, with a condition and an inline handler", ".tsx", "export const A = ({ note, can }) => <li>{note.title}{can.delete ? (<button onClick={() => deleteNote(note.id)}>Delete</button>) : null}</li>;"],
  ["a permission, with &&", ".tsx", row("", "{user.canDelete && (<button onClick={handleDelete}>Delete</button>)}")],
  ["a permission in a title", ".vue", vue(`<button @click="handleDelete" :title="can.delete ? 'Delete' : 'Not allowed'">Delete</button>`)],
  ["text in front that asks something else", ".tsx", row("", "<h2>Delete note</h2><p>Need help?</p><button onClick={handleDelete}>Delete</button>")],

  // The question belongs to another delete.
  ["another question in React", ".tsx", row(flag, "<div>{armed ? <button onClick={() => deleteAccount()}>Go</button> : <button onClick={() => setArmed(true)}>Delete account</button>}</div><div><button onClick={handleDelete}>Remove photo</button></div>")],
  ["another question in Vue", ".vue", vue('<button v-if="armed" @click="deleteAccount()">Go</button><button v-else @click="armed = true">Delete account</button><button @click="handleDelete">Remove photo</button>')],
  ["another question in Svelte", ".svelte", svelte("{#if armed}<button onclick={() => deleteAccount()}>Go</button>{:else}<button onclick={() => (armed = true)}>Delete account</button>{/if}<button onclick={handleDelete}>Remove photo</button>")],
  ["another question in Angular", ".html", '@if (armed) {<button (click)="deleteAccount()">Go</button>} @else {<button (click)="armed = true">Delete account</button>}<button (click)="deletePhoto(photo.id)">Remove photo</button>'],
  ["the next method asks", ".vue", `<script>
export default { methods: { async remove() { await axios.delete('/x') }, clear() { this.$confirm('Sure?') } } }
</script>
<template><button @click="remove">Delete</button></template>`],
];
