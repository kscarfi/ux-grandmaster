import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scanText, RULES } from "../lib/ux-rules.mjs";
import { detectPlatforms } from "../lib/platforms.mjs";
import { Source } from "../lib/source.mjs";
import * as corpus from "./corpus/score.mjs";
import { fill, growsTooFast } from "./corpus/growth.mjs";
import { ASKS_IN_PLACE, DOES_NOT_ASK } from "./corpus/delete-cases.mjs";
import { REVIEW_CASES } from "./corpus/review-cases.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "uxg.mjs");
const ids = (text, ext) => scanText(text, ext).map((f) => f.rule);
const has = (text, ext, id) => ids(text, ext).includes(id);

// Each case: [rule, ext, should flag, should not flag]
const CASES = [
  ["img-missing-alt", ".html", '<img src="a.png">', '<img src="a.png" alt="">'],
  ["icon-button-no-name", ".html", '<button><svg aria-hidden="true"></svg></button>', '<button aria-label="Close"><svg></svg></button>'],
  ["icon-button-no-name", ".tsx", "<button onClick={x}><CloseIcon /></button>", "<button onClick={x}><CloseIcon /> Close</button>"],
  ["placeholder-as-label", ".html", '<input placeholder="Email">', '<label for="e">Email</label><input id="e" placeholder="name@example.com">'],
  ["placeholder-as-label", ".tsx", '<input placeholder="Search…" />', '<input placeholder="Search…" aria-label="Search" />'],
  ["clickable-non-button", ".tsx", "<div onClick={open}>Open</div>", '<div role="button" tabIndex={0} onClick={open}>Open</div>'],
  ["clickable-non-button", ".vue", '<div @click="open">Open</div>', '<button @click="open">Open</button>'],
  ["focus-outline-removed", ".css", "button { outline: none; }", "button { outline: none; } button:focus-visible { outline: 2px solid; }"],
  ["focus-outline-removed", ".tsx", '<input className="focus:outline-none" />', '<input className="focus:outline-none focus-visible:ring-2" />'],
  ["zoom-disabled", ".html", '<meta name="viewport" content="width=device-width, user-scalable=no">', '<meta name="viewport" content="width=device-width, initial-scale=1">'],
  ["positive-tabindex", ".html", '<a tabindex="3" href="/">x</a>', '<div tabindex="-1"></div>'],
  ["html-missing-lang", ".html", "<html><head></head></html>", '<html lang="en"><head></head></html>'],
  ["autoplay-media", ".html", '<video autoplay src="a.mp4"></video>', '<video autoplay muted src="a.mp4"></video>'],
  ["heading-level-skip", ".html", "<h1>A</h1><h3>B</h3>", "<h1>A</h1><h2>B</h2><h3>C</h3>"],
  ["native-blocking-dialog", ".ts", 'if (!confirm("Delete?")) return;', "const confirmed = useConfirm();"],
  ["raw-error-shown", ".tsx", "<p>{error.message}</p>", "<p>{t('errors.network')}</p>"],
  ["vague-button-label", ".html", "<button>Submit</button>", "<button>Create account</button>"],
  ["disabled-submit", ".tsx", "<button disabled={!isValid}>Save</button>", "<button disabled={isSaving}>Save</button>"],
  ["tiny-text", ".css", ".note { font-size: 10px; }", ".note { font-size: 12px; }"],
  ["link-without-href", ".html", '<a href="#" onclick="go()">Go</a>', '<a href="/settings">Settings</a>'],
  [
    "data-without-loading-state",
    ".tsx",
    "useEffect(() => { fetch('/api').then(r => r.json()).then(setItems).catch(setError) }, []);",
    "const { data, isLoading, error } = useQuery(['x'], f);",
  ],
  [
    "data-without-error-state",
    ".tsx",
    "const [loading, setLoading] = useState(true); fetch('/api').then(r => r.json()).then(setItems);",
    "fetch('/api').then(r => r.json()).catch(() => setError(true));",
  ],
  ["list-without-empty-state", ".tsx", "return <ul>{items.map((i) => <li key={i.id}>{i.name}</li>)}</ul>;", "if (!items.length) return <Empty />; return <ul>{items.map((i) => <li>{i}</li>)}</ul>;"],
  ["destructive-without-confirm", ".tsx", "<button onClick={() => deleteAccount(id)}>Delete</button>", "<button onClick={() => setConfirmOpen(true)}>Delete</button><Dialog />"],
  ["swiftui-fixed-font-size", ".swift", "Text(\"Hi\").font(.system(size: 14))", "Text(\"Hi\").font(.body)"],
  ["swiftui-icon-button-no-label", ".swift", 'Button { close() } label: { Image(systemName: "xmark") }', 'Button { close() } label: { Image(systemName: "xmark") }.accessibilityLabel("Close")'],
  ["swiftui-tap-gesture-on-view", ".swift", "Text(\"Open\").onTapGesture { open() }", 'Button("Open") { open() }'],
  ["swiftui-small-target", ".swift", "Button { x() } label: { Image(systemName: \"plus\") }.frame(width: 24, height: 24)", "Button { x() } label: { Text(\"Add\") }.frame(width: 120, height: 44)"],
  ["compose-icon-no-description", ".kt", "IconButton(onClick = { close() }) { Icon(Icons.Default.Close, contentDescription = null) }", 'IconButton(onClick = { close() }) { Icon(Icons.Default.Close, contentDescription = "Close") }'],
  ["compose-small-target", ".kt", "Box(Modifier.size(24.dp).clickable { x() })", "Box(Modifier.size(48.dp).clickable { x() })"],
  ["compose-clickable-no-role", ".kt", "Box(Modifier.clickable { open() })", "Box(Modifier.clickable(role = Role.Button, onClickLabel = \"Open\") { open() })"],
  ["flutter-gesture-no-semantics", ".dart", "GestureDetector(onTap: open, child: Text('Open'))", "Semantics(button: true, label: 'Open', child: GestureDetector(onTap: open, child: Text('Open')))"],
  ["flutter-iconbutton-no-tooltip", ".dart", "IconButton(icon: Icon(Icons.close), onPressed: close)", "IconButton(icon: Icon(Icons.close), tooltip: 'Close', onPressed: close)"],
  [
    "rn-pressable-no-label",
    ".tsx",
    "import { Pressable } from 'react-native';\n<Pressable onPress={x}><Icon /></Pressable>",
    "import { Pressable } from 'react-native';\n<Pressable accessibilityLabel=\"Close\" onPress={x}><Icon /></Pressable>",
  ],
];

for (const [rule, ext, bad, good] of CASES) {
  test(`${rule} (${ext}) flags the problem and accepts the fix`, () => {
    assert.ok(has(bad, ext, rule), `expected ${rule} on: ${bad}`);
    assert.ok(!has(good, ext, rule), `did not expect ${rule} on: ${good}`);
  });
}

test("every rule has a test case and complete metadata", () => {
  const tested = new Set(CASES.map((c) => c[0]));
  for (const r of RULES) {
    assert.ok(tested.has(r.id), `no test for ${r.id}`);
    assert.ok(r.title && r.principle && r.fix && ["high", "medium", "low"].includes(r.severity), r.id);
  }
});

// Code that the rules of 1.3.0 judged wrongly, and mistakes found on open source projects.
// Each case: [rule, ext, code, should it be reported]
const TRICKY = [
  ["icon-button-no-name", ".tsx", "<button onClick={() => close()}><CloseIcon/></button>", true],
  ["icon-button-no-name", ".tsx", '<button onClick={() => close()} aria-label="Close"><CloseIcon/></button>', false],
  ["icon-button-no-name", ".tsx", "<button {...triggerProps}><CloseIcon/></button>", false],
  ["icon-button-no-name", ".tsx", '<MenuTrigger render={<Button aria-label="Options" />}><MoreIcon/></MenuTrigger>', false],
  ["icon-button-no-name", ".tsx", "<button onClick={() => close()}>{/* <CloseIcon/> */}Close</button>", false],
  ["icon-button-no-name", ".html", "<!-- <button><svg></svg></button> --><p>Text</p>", false],
  ["img-missing-alt", ".tsx", "<img {...props}>", false],
  ["img-missing-alt", ".tsx", "<img src={a > b ? x : y} alt=\"Profile\" />", false],
  ["img-missing-alt", ".tsx", "<img src={a > b ? x : y} />", true],
  ["img-missing-alt", ".tsx", "const example = '<img src=\"a.png\">';", false],
  ["img-missing-alt", ".vue", '<template><img :src="user.photo" :alt="user.name"></template>', false],
  ["img-missing-alt", ".vue", '<template><img :src="user.photo"></template>', true],
  ["img-missing-alt", ".svelte", "<img {src} {alt}>", false],
  ["img-missing-alt", ".html", '<img [src]="photo" [attr.alt]="name">', false],
  ["destructive-without-confirm", ".tsx", "const handleDelete = () => api.delete(id);\nexport const A = () => <button onClick={handleDelete}>Delete</button>;", true],
  ["destructive-without-confirm", ".tsx", "const handleDelete = () => setDeleteOpen(true);\nexport const A = () => <button onClick={handleDelete}>Delete</button>;", false],
  ["destructive-without-confirm", ".tsx", "<button onClick={() => remove(index)}>Remove</button>", false],
  ["focus-outline-removed", ".css", "a:focus-visible { outline: 2px solid; }\ninput:focus { outline: none; }", true],
  ["focus-outline-removed", ".css", ":focus { outline: none; }\n:focus-visible { outline: 2px solid; }", false],
  ["focus-outline-removed", ".css", ".dialog-content { outline: none; }", false],
  ["focus-outline-removed", ".tsx", 'const dialogClasses = cva("fixed rounded focus-visible:outline-none", {});', false],
  ["clickable-non-button", ".vue", '<template><div class="dialog-mask" @click="close" /></template>', false],
  ["native-blocking-dialog", ".svelte", "<Modal>{#snippet prompt()}<p>Sure?</p>{/snippet}</Modal>", false],
  ["raw-error-shown", ".ts", "let lastError = '';\ntry { run(); } catch (e) { lastError = e.message; }\nlogger.warn(lastError);", false],
  ["raw-error-shown", ".ts", "onError: (err) => { toast.error(err.message); }", true],
  ["raw-error-shown", ".ts", "save().subscribe({ error: (e) => this.snackBar.open(e.message, 'Close') });", true],
  ["raw-error-shown", ".tsx", "catch (err) { const message = `${err.statusCode}: ${err.message}`; showToast(message, 'error'); }\nreturn <p>x</p>;", true],
  ["raw-error-shown", ".ts", "catch (err) { const message = `${err.statusCode}: ${err.message}`; toast.error(message); }", true],
  ["raw-error-shown", ".tsx", "catch (err) { const message = `${err.statusCode}: ${err.message}`; logger.warn(message); }\nreturn <p>x</p>;", false],
  ["list-without-empty-state", ".tsx", "return <ul>{product.images.slice(1).map((i) => <li key={i.url}><img src={i.url} alt={i.alt} /></li>)}</ul>;", false],
  ["data-without-error-state", ".tsx", "const [busy, setBusy] = useState(false); const save = async () => { const response = await fetch('/me', { method: 'PATCH' }); if (!response?.ok) { return toast({ title: 'Your name was not updated.' }); } };\nreturn <form onSubmit={save} />;", false],
  ["data-without-loading-state", ".tsx", "export function useMessages(locale) { return trpc.viewer.i18n.get.useQuery({ locale }); }", false],
  ["data-without-error-state", ".tsx", "const load = async () => { return fetch('/list').then((r) => r.json()); };\nuseEffect(() => { load().then(setItems); }, []);\nreturn <List items={items} />;", true],
  ["clickable-non-button", ".html", "<div ngListbox [tabindex]=\"-1\" (click)=\"commit()\" (keydown.enter)=\"commit()\"></div>", false],
  ["clickable-non-button", ".html", "<div class=\"row\" (click)=\"open()\" (keydown.enter)=\"open()\">Row</div>", true],
  ["focus-outline-removed", ".scss", ".tab-body { outline: 0; }", false],
  ["list-without-empty-state", ".html", "<ul>@for (fruit of fruits; track fruit) { <li>{{ fruit }}</li> }</ul>", false],
  ["list-without-empty-state", ".html", "<ul>@for (order of orders(); track order.id) { <li>{{ order.name }}</li> }</ul>", true],
  ["list-without-empty-state", ".html", "<ul><li *ngFor=\"let order of orders$ | async\">{{ order.name }}</li></ul>", true],
  ["list-without-empty-state", ".html", "<ul ngListbox>@for (fruit of fruits(); track fruit) { <li ngOption [value]=\"fruit\">{{ fruit }}</li> }</ul>", false],
  ["list-without-empty-state", ".tsx", "return <div>{Object.entries(palette).map(([key, value]) => <Swatch key={key} color={value} />)}</div>;", false],
  ["list-without-empty-state", ".tsx", "return <div>{shirtSizes.map((size) => <Chip key={size}>{size}</Chip>)}</div>;", false],
  ["clickable-non-button", ".html", "<div class=\"field\" (click)=\"control.onContainerClick($event)\"><ng-content /></div>", false],
  ["compose-clickable-no-role", ".kt", "Spacer(Modifier.fillMaxSize().background(scrim).clickable(interactionSource = source, indication = null) { onDismiss() })", false],
  ["compose-clickable-no-role", ".kt", "Box(Modifier.size(48.dp).clickable { onDismiss() }) { Icon(Icons.Default.Close, \"Close\") }", true],
  ["list-without-empty-state", ".tsx", "return <svg viewBox=\"0 0 24 24\">{shapes.map((d, i) => <path key={i} d={d} />)}</svg>;", false],
  ["raw-error-shown", ".vue", "<script setup>try { await send() } catch (err) { failed.value = String(err) }</script><template><p>{{ failed }}</p></template>", true],
  ["destructive-without-confirm", ".jsx", "const deleteCard = async (id) => { await api.delete(id); };\nconst clear = () => { if (window.confirm('Sure?')) api.clear(); };\nexport const A = () => <button onClick={() => deleteCard(1)}>Delete</button>;", true],
  ["destructive-without-confirm", ".jsx", "const deleteCard = async (id) => { if (window.confirm('Sure?')) await api.delete(id); };\nexport const A = () => <button onClick={() => deleteCard(1)}>Delete</button>;", false],
  ["data-without-loading-state", ".svelte", "<script>async function pay() { paying = true; await fetch('/pay', { method: 'POST' }); paying = false; }</script><button onclick={pay}>Pay</button>", false],
  ["data-without-loading-state", ".vue", "<script setup>const editing = ref(false); onMounted(async () => { list.value = await (await fetch('/list')).json() })</script><template><button @click=\"editing = true\">Edit</button></template>", true],
  ["data-without-loading-state", ".tsx", "const [sending, setSending] = useState(false);\nuseEffect(() => { fetch('/messages').then(show); }, []);\nreturn <button disabled={sending}>Send</button>;", true],
  ["data-without-loading-state", ".tsx", "const mock = { useQuery() { return { data: [] }; } };\nexport const A = () => <Page api={mock} />;", false],
  ["list-without-empty-state", ".html", "@for (animal of animals; track animal) {<mat-option>{{animal}}</mat-option>}", false],
  ["list-without-empty-state", ".ts", "@Component({ template: `@for (f of fruits; track f) {<li>{{f}}</li>}` })\nclass A {\n  fruits = signal(['Apple', 'Pear']);\n}", false],
  ["rn-pressable-no-label", ".tsx", 'import { Pressable, Text } from "react-native";\nexport const A = () => <Pressable onPress={save}><Text>Save</Text></Pressable>;', false],
  ["rn-pressable-no-label", ".tsx", 'import { Pressable } from "react-native";\nexport const A = () => <Pressable onPress={() => close()}><CloseIcon /></Pressable>;', true],
  ["swiftui-icon-button-no-label", ".swift", 'Button(action: close) { Image(systemName: "xmark") }', true],
  ["swiftui-icon-button-no-label", ".swift", 'Button(action: close) { Image(systemName: "xmark") }.accessibilityLabel("Close")', false],
  ["swiftui-tap-gesture-on-view", ".swift", "header\n  #if !os(visionOS)\n    .background(.red)\n  #endif\n  .onTapGesture { open() }", true],
  ["compose-icon-no-description", ".kt", "Box(Modifier.clickable { close() }) { Icon(Icons.Default.Close, contentDescription = null) }", true],
  ["compose-icon-no-description", ".kt", "Row(Modifier.clickable { open() }) { Icon(Icons.Default.Info, contentDescription = null); Text(\"Help\") }", false],
  ["flutter-gesture-no-semantics", ".dart", "InkWell(onTap: open, child: Icon(Icons.add))", true],
  ["flutter-gesture-no-semantics", ".dart", "GestureDetector(onTap: () => FocusScope.of(context).unfocus(), child: page)", false],
  ["raw-error-shown", ".tsx", "catch (e) { Toast.show(`Could not update: ${e.message}`, { type: 'error' }); }\nreturn <p />;", true],
  ["raw-error-shown", ".ts", "catch (e) { ToastAndroid.show(e.message, ToastAndroid.SHORT); }", true],
  ["raw-error-shown", ".tsx", "catch (e) { toast.error(t`Could not save: ${e.message}`); }\nreturn <p />;", true],
  ["raw-error-shown", ".tsx", "catch (e) { toast.error(t(e.message)); }\nreturn <p />;", false],
  ["raw-error-shown", ".tsx", "catch (e) { toast.error(t(`errors.${e.message}`)); }\nreturn <p />;", false],
  ["raw-error-shown", ".tsx", "catch (e) { logger.warn(t('failed', { reason: e.message })); }\nreturn <p />;", false],
  ["raw-error-shown", ".tsx", "return <p>{t('failed', { reason: error.message })}</p>;", true],
  ["raw-error-shown", ".tsx", "catch (e) { this.setState({ error: e.message }); }\nreturn <p />;", true],
  ["raw-error-shown", ".tsx", "catch (e) { setForm({ name: e.message }); }\nreturn <p />;", false],
  ["raw-error-shown", ".ts", "catch (e) { set({ error: e.message }); }", false],
  ["focus-outline-removed", ".css", ".chat:focus-within { border-color: blue; }\n.chat-input { outline: none; }", false],
  ["focus-outline-removed", ".css", ".input-wrap:focus-within { border-color: blue; }\n.city { outline: none; }", true],
  ["focus-outline-removed", ".css", ".input-wrap:focus-within { border-color: blue; }\ntextarea { outline: none; }", false],
  ["focus-outline-removed", ".css", ".search:focus-within { border-color: blue; }\n.login input { outline: none; }", true],
  ["focus-outline-removed", ".css", ".menu:focus-within .items { opacity: 1; }\n.menu input { outline: none; }", true],
  ["focus-outline-removed", ".css", ".tabs:focus-within .tab.active { outline: 2px solid; }\n.tabs { outline: none; }", false],
  ["focus-outline-removed", ".css", ".tabs:focus-within .tab.active { box-shadow: 0 0 0 2px blue; }\n.tabs { outline: none; }", false],
  ["focus-outline-removed", ".css", ".code:focus-within .digit.active { border-color: blue; }\n.code input { outline: none; }", false],
  // The edge of a menu that opens is no focus ring.
  ["focus-outline-removed", ".css", ".dropdown:focus-within .dropdown-menu { display: block; border: 1px solid #ccc; }\n.dropdown .dropdown-toggle { outline: none; }", true],
  ["focus-outline-removed", ".css", ".nav:focus-within .submenu { visibility: visible; opacity: 1; box-shadow: 0 8px 20px #0002; }\n.nav a { outline: none; }", true],
  ["focus-outline-removed", ".css", ".search:focus-within .suggestions { display: block; box-shadow: 0 4px 12px #0002; }\n.search input { outline: none; }", true],
  ["focus-outline-removed", ".css", ".nav:focus-within .submenu { border: 1px solid #ccc; }\n.nav:focus-within .submenu { max-height: 400px; }\n.nav a { outline: none; }", true],
  // The ring stands on the element next to a hidden input.
  ["focus-outline-removed", ".css", ".check input { outline: none; }\n.check input:focus-visible + .box { outline: 2px solid #06f; }", false],
  ["focus-outline-removed", ".css", ".radio__input { outline: none; }\n.radio__input:focus-visible + .radio__dot { box-shadow: 0 0 0 2px #06f; }", false],
  ["focus-outline-removed", ".css", ".radio__input { outline: none; }\n.other__input:focus-visible + .radio__dot { box-shadow: 0 0 0 2px #06f; }", true],
  ["focus-outline-removed", ".css", ".field input { outline: none; }\n.field:focus-within .ring { opacity: 1; box-shadow: 0 0 0 2px #06f; }", false],
  ["focus-outline-removed", ".css", ".field:has(input:focus-visible) { box-shadow: 0 0 0 2px blue; }\n.field input { outline: none; }", false],
  ["focus-outline-removed", ".css", ".a:focus { outline: 2px solid !important; }\n.a:focus { outline: 1px solid; }\n.a { outline: none !important; }", false],
  ["icon-button-no-name", ".tsx", 'import { X } from "lucide-react";\n<Dialog.Close asChild><Button aria-label="Close"><X /></Button></Dialog.Close>', false],
  ["icon-button-no-name", ".tsx", 'import { X } from "lucide-react";\n<ContextMenu.Trigger><X /></ContextMenu.Trigger>', false],
  ["icon-button-no-name", ".tsx", 'import { X } from "lucide-react";\n<button aria-label={""}><X /></button>', true],
  ["icon-button-no-name", ".ts", '@Component({ template: `<button attr.aria-label="Close {{ name }}"><mat-icon>x</mat-icon></button>` }) class A {}', false],
  ["icon-button-no-name", ".html", '<button attr.aria-label="Close"><mat-icon>x</mat-icon></button>', true], // Angular reads attr. only with {{ }}
  ["placeholder-as-label", ".html", '<input aria-label="" placeholder="Email">', true],
  ["rn-pressable-no-label", ".tsx", 'import { Pressable } from "react-native";\nexport const A = () => <Pressable accessibilityLabel="" onPress={close}><CloseIcon /></Pressable>;', true],
  ["img-missing-alt", ".ts", `@Component({ template: "<img [src]='u'>" }) class A {}`, true],
  ["img-missing-alt", ".ts", `@Component({ template: '<img [src]="u" alt="">' }) class A {}`, false],
  ["img-missing-alt", ".ts", `@Component({ template: '<img ' + 'alt="">' }) class A {}`, false],
  ["img-missing-alt", ".html", "<textarea><img src=x></textarea><img src=y>", true],
  ["img-missing-alt", ".html", "<textarea><img src=x>", true], // without an end the rest is not hidden
  ["raw-error-shown", ".vue", "<template><textarea>{{ error.message }}</textarea></template>", true],
  // The message is only looked at, and the text is written for people.
  ["raw-error-shown", ".tsx", "catch (err) { setError(err.message.includes('network') ? 'You are offline.' : 'Could not save.'); }\nreturn <p>{error}</p>;", false],
  ["raw-error-shown", ".tsx", "catch (err) { toast.error(err.message === 'offline' ? 'You are offline.' : 'Could not save.'); }\nreturn <p>x</p>;", false],
  ["raw-error-shown", ".tsx", "catch (err) { toast.error(err.message?.toLowerCase().match(/network/) ? 'You are offline.' : 'Could not save.'); }\nreturn <p>x</p>;", false],
  ["raw-error-shown", ".vue", "<template><p>{{ error.message === 'offline' ? 'You are offline.' : 'Could not save.' }}</p></template>", false],
  ["raw-error-shown", ".tsx", "catch (err) { toast.error(err.message.includes('network') ? 'You are offline.' : err.message); }\nreturn <p>x</p>;", true],
  ["raw-error-shown", ".tsx", "catch (err) { toast.error(err.message ? err.message : 'Could not save.'); }\nreturn <p>x</p>;", true],
  ["raw-error-shown", ".tsx", "catch (err) { setError(err.message && err.message.includes('x') ? 'You are offline.' : 'Could not save.'); }\nreturn <p>{error}</p>;", false],
  ["raw-error-shown", ".tsx", "export const A = ({ error }) => <div>{error.message && <p>Could not load the list.</p>}</div>;", false],
  ["raw-error-shown", ".tsx", "export const A = ({ error }) => <div>{error.message && <p>{error.message}</p>}</div>;", true],
  ["raw-error-shown", ".tsx", "catch (err) { toast.error(err.message.split(':')[0]); }\nreturn <p>x</p>;", true],
  ["swiftui-tap-gesture-on-view", ".swift", "Text(\"Open\")\n  .onTapGesture(count: 2) { zoom() }\n  .onTapGesture { open() }", true],
  ["swiftui-small-target", ".swift", "Text(\"x\")\n  .onTapGesture(count: 2) { zoom() }\n  .frame(width: 20, height: 20)\n  .onTapGesture { open() }\n  .padding(20)", true],
];

// What a handler called handleDelete does, and whether it has to be reported. When a question
// may come from somewhere else, the rule stays silent.
const DELETE_HANDLERS = [
  // It deletes: a busy flag or a toast is no question.
  ["async () => { setIsDeleting(true); await deleteNote(id); setIsDeleting(false); }", true],
  ["async () => { setRemovingIds((s) => [...s, id]); await deleteNote(id); setRemovingIds((s) => s.filter((x) => x !== id)); }", true],
  ["async () => { setDeletingId(id); await fetch(`/notes/${id}`, { method: 'delete' }); setDeletingId(null); }", true],
  ["async () => { setPending(true); await db.from('notes').delete().eq('id', id); }", true],
  ["async () => { await ensureSession(); await refundOrder(id); await deleteOrder(id); }", true],
  ["() => { startTransition(async () => { setDeleting(true); await deleteNote(id); }); }", true],
  ["async () => { await deleteNote(id); Alert.alert('Deleted', 'The note is gone.'); }", true],
  ["async () => { await save({ removed: id }); toast.show('Note removed'); }", true],
  // It asks or opens something.
  ["async () => { const ok = await ask('Delete note'); if (!ok) return; setIsDeleting(true); await deleteNote(id); }", false],
  ["() => { if (window.confirm('Delete it?')) fetch(url, { method: 'DELETE' }); }", false],
  ["() => { Alert.alert('Delete note?', 'It goes away.', [{ text: 'Delete', onPress: () => deleteNote(id) }]); }", false],
  ["() => { setSelected(note); setDeleteOpen(true); }", false],
  ["() => { setDeletingId(id); }", false],
  ["() => { setNoteToRemove(note); }", false],
  ["() => { setNext(() => () => deleteNote(id)); setPendingAction('delete'); }", false],
  ["() => { deletePrompt.open(note); }", false],
  ["() => { sheetRef.current?.present(); }", false],
  ["() => { openPanel(note); }", false],
  ["() => { if (rows.length > 1) { setDeleteOpen(true); return; } deleteRow(id); }", false],
  ["() => { toast('Deleted', { action: { label: 'Undo', onClick: restore } }); deleteNote(id); }", false],
  // It is the button in the dialog, or the parent decides.
  ["async () => { await deleteNote(deletingId); setDeletingId(null); }", false],
  ["async () => { await deleteNote(id); setOpen(false); }", false],
  ["async () => { setIsDeleting(true); await onDelete(id); setIsDeleting(false); }", false],
];

for (const [handler, reported] of DELETE_HANDLERS) {
  test(`a delete handler is ${reported ? "reported" : "left alone"}: ${handler}`, () => {
    const id = "destructive-without-confirm";
    assert.equal(has(`const handleDelete = ${handler};\nexport const A = () => <Button onClick={handleDelete}>Delete</Button>;`, ".tsx", id), reported);
    if (!handler.startsWith("async")) assert.equal(has(`export const A = () => <Button onClick={${handler}}>Delete</Button>;`, ".tsx", id), reported, "inline");
  });
}

test("a delete handler is found in Vue, Svelte and Angular too", () => {
  const vue = (body) => `<script setup>const handleDelete = async () => { ${body} }</script><template><button @click="handleDelete">Delete</button></template>`;
  const svelte = (body) => `<script>async function removeNote(n) { ${body} }</script><button onclick={() => removeNote(n)}>Delete</button>`;
  const angular = (body) => `@Component({ template: \`<button (click)="deleteUser(u)">Delete</button>\` }) class A { deleteUser(u) { ${body} } }`;
  const cases = [
    [".vue", vue("isDeleting.value = true; await api.delete('/x'); isDeleting.value = false"), true],
    [".vue", vue("deleteOpen.value = true"), false],
    [".svelte", svelte("deleting = true; await fetch(n.url, { method: 'DELETE' }); deleting = false"), true],
    [".svelte", svelte("removing = n"), false],
    [".ts", angular("this.deleting = true; this.http.delete(u.url).subscribe(() => { this.deleting = false; });"), true],
    [".ts", angular("this.userToRemove.set(u);"), false],
  ];
  for (const [ext, code, reported] of cases) assert.equal(has(code, ext, "destructive-without-confirm"), reported, code);
});

test("a question next to the button counts, also without a dialog element", () => {
  const panel = (text) => `const handleDelete = async () => { setIsDeleting(true); await deleteNote(id); };\nexport const A = () => <div className="panel"><p>${text}</p><div><Button onClick={handleDelete}>Delete</Button></div></div>;`;
  assert.equal(has(panel("Delete this note?"), ".tsx", "destructive-without-confirm"), false);
  assert.equal(has(panel("A note"), ".tsx", "destructive-without-confirm"), true);
});

test("a function that asks is found behind the handler that calls it", () => {
  const code = (body) => `const removeNote = (n) => { ${body} };\nconst handleDelete = () => { removeNote(note); };\nexport const A = () => <Button onClick={handleDelete}>Delete</Button>;`;
  assert.equal(has(code("setRemoveOpen(true);"), ".tsx", "destructive-without-confirm"), false);
  assert.equal(has(code("api.delete(n.id);"), ".tsx", "destructive-without-confirm"), true);
  assert.equal(has(code("handleDelete(); api.delete(n.id);"), ".tsx", "destructive-without-confirm"), true, "functions that call each other");
});

test("a component that asks in place is left alone", () => {
  assert.deepEqual(ASKS_IN_PLACE.filter(([, ext, code]) => has(code, ext, "destructive-without-confirm")).map(([name]) => name), []);
});

test("a delete with a busy flag, a menu, a permission or the question of another delete is reported", () => {
  assert.deepEqual(DOES_NOT_ASK.filter(([, ext, code]) => !has(code, ext, "destructive-without-confirm")).map(([name]) => name), []);
});

test("the cases of the review of 1.3.1", () => {
  const wrong = [];
  for (const [rule, cases] of Object.entries(REVIEW_CASES)) {
    for (const [ext, reported, code] of cases) if (has(code, ext, rule) !== reported) wrong.push(`${rule} ${reported ? "misses" : "reports"} ${ext}: ${code}`);
  }
  assert.deepEqual(wrong, []);
});

for (const [rule, ext, code, reported] of TRICKY) {
  test(`${rule} ${reported ? "reports" : "ignores"} ${ext}: ${code.replace(/\s+/g, " ").slice(0, 90)}`, () => {
    assert.equal(has(code, ext, rule), reported);
  });
}

// The lowest precision and recall on the labelled files in corpus/, for all rules together and for each.
const ALL_RULES = 0.95;
const EACH_RULE = 0.75;

for (const set of corpus.sets()) {
  test(`corpus ${set}: precision and recall of the rules`, (t) => {
    const result = corpus.score(set, scanText);
    t.diagnostic(`\n${corpus.table(result)}`);
    const list = result.misses.join("\n");
    const sum = corpus.total([result]);
    assert.ok(corpus.precision(sum) >= ALL_RULES && corpus.recall(sum) >= ALL_RULES, list);
    for (const [id, c] of result.rules) assert.ok(corpus.precision(c) >= EACH_RULE && corpus.recall(c) >= EACH_RULE, `${id}\n${list}`);
  });

  test(`corpus ${set}: every label quotes its line and names a rule`, () => {
    const known = new Set(RULES.map((r) => r.id));
    for (const l of corpus.readLabels(set)) {
      const line = corpus.readSource(set, l.file).split("\n")[l.line - 1] ?? "";
      assert.ok(known.has(l.rule) && l.quote && line.trim().startsWith(l.quote), `${l.file}:${l.line} ${l.rule}`);
    }
  });
}

test("the corpus covers every rule", () => {
  const labels = Object.fromEntries(corpus.sets().map((set) => [set, corpus.readLabels(set).filter((l) => l.sign !== "?")]));
  assert.ok(new Set(labels.main.map((l) => l.file)).size >= 12 && labels.main.length >= 120);
  assert.ok(labels["held-out"].length >= 40);
  const reported = new Set(Object.values(labels).flat().filter((l) => l.sign === "+").map((l) => l.rule));
  assert.deepEqual(RULES.map((r) => r.id).filter((id) => !reported.has(id)), []);
});

// scanText hides an error in a rule, so the rules are called here without it.
test("no rule throws, also when a file ends too early", () => {
  const texts = [...ASKS_IN_PLACE, ...DOES_NOT_ASK].map(([, ext, code]) => [ext, code]);
  for (const set of corpus.sets()) {
    for (const file of new Set(corpus.readLabels(set).map((l) => l.file))) texts.push([extname(file), corpus.readSource(set, file)]);
  }
  for (const [ext, text] of texts) {
    for (let part = 1; part <= 20; part++) {
      const source = new Source(text.slice(0, Math.ceil((text.length * part) / 20)), ext);
      for (const rule of RULES) if (rule.exts.includes(ext)) rule.test(source, {});
    }
  }
});

test("the quick look for words before a file is read hides no finding", () => {
  const texts = [...CASES.map(([, ext, bad]) => [ext, bad]), ...TRICKY.map(([, ext, code]) => [ext, code]), ...Object.values(REVIEW_CASES).flat().map(([ext, , code]) => [ext, code]), ...[...ASKS_IN_PLACE, ...DOES_NOT_ASK].map(([, ext, code]) => [ext, code])];
  for (const set of corpus.sets()) for (const file of new Set(corpus.readLabels(set).map((l) => l.file))) texts.push([extname(file), corpus.readSource(set, file)]);
  for (const [ext, text] of texts) {
    const source = new Source(text, ext);
    const all = RULES.filter((r) => r.exts.includes(ext)).flatMap((r) => r.test(source, {}).map((f) => `${r.id}:${f.line}`));
    assert.deepEqual(new Set(scanText(text, ext).map((f) => `${f.rule}:${f.line}`)), new Set(all), text.slice(0, 200));
  }
});

test("Windows line ends change nothing", () => {
  const places = (text, ext) => scanText(text, ext).map((f) => `${f.rule}:${f.line}`);
  for (const file of new Set(corpus.readLabels("main").map((l) => l.file))) {
    const text = corpus.readSource("main", file).replaceAll("\r\n", "\n");
    assert.deepEqual(places(text.replaceAll("\n", "\r\n"), extname(file)), places(text, extname(file)), file);
  }
});

test("the time for a file grows with its size and not faster, up to 1 MB", () => {
  /** Each unit has another name: .b0:focus {} .b0 {} .b1:focus {} ... */
  const numbered = (unit) => (size) => {
    let text = "";
    for (let n = 0; text.length < size; n++) text += unit.replaceAll("#", n);
    return text;
  };
  const inputs = [
    ["<div onClick={", ".tsx"],
    ["<img ", ".html"],
    // One chain of modifiers, and many rules that have to be compared.
    [".onTapGesture { }\n", ".swift", "Text(x)\n"],
    [".frame(width: 20, height: 20).onTapGesture { }\n", ".swift", "Text(x)\n"],
    [".clickable { open() }\n", ".kt", "Box(Modifier\n"],
    [numbered(".b#:focus-visible { box-shadow: 0 0 0 2px; }\n.b# { outline: none; }\n"), ".css"],
    [numbered(".p a.b#:focus-visible { outline: 1px solid; }\n.p a.c# { outline: none; }\n"), ".css"],
    [numbered(".f#:focus-within { border-color: red; }\n.f# input { outline: none; }\n"), ".css"],
    ["a:focus-visible { outline: 1px solid; }\na { outline: none !important; }\n", ".css"],
    ["{outline: 'none'}\n", ".tsx"],
    ["<p style={{outline: 'none'}} />", ".tsx"],
    ["<p>{e.message}</p>", ".tsx"],
    ["@for (a of b(); track a) {", ".html"],
    ["<button onClick={() => db.doc(id).delete()}>x</button>\n", ".tsx"],
    // Many deletes, each with a handler, a state or a condition of its own.
    [numbered("const deleteNote# = () => { if (!a) { setA(true); return; } x ? y() : setB(1); if (c) d(); api.delete('/x'); };\nexport const A# = () => <button onClick={deleteNote#}>Delete</button>;\n"), ".tsx"],
    [numbered("const A# = () => { const [s#, setS#] = useState(false); return s# ? <button onClick={() => deleteNote(id)}>Go</button> : <button onClick={() => setS#(true)}>Delete</button>; };\n"), ".tsx"],
    [(size) => `const A = () => <div><input value={typed} />\n${numbered("{a# && <button disabled={typed !== b#} onClick={() => deleteNote(id)}>Go</button>}\n")(size)}`, ".tsx"],
    [numbered('@if (a#) {<button (click)="deleteNote(id)">Go</button>\n'), ".html"],
    [(size) => numbered("{@if a#}<button onclick={() => deleteNote(id)}>Go</button>\n")(size).replaceAll("{@if", "{#if"), ".svelte"],
  ];
  const seen = new Set();
  for (const { file } of corpus.readLabels("main")) {
    if (seen.has(extname(file))) continue;
    seen.add(extname(file));
    inputs.push([corpus.readSource("main", file), extname(file)]);
  }
  for (const [unit, ext, before = ""] of inputs) {
    const make = typeof unit === "string" ? (size) => before + fill(unit, size) : unit;
    assert.equal(growsTooFast((text) => scanText(text, ext), make), null, `${ext} ${JSON.stringify(make(50))}`);
  }
});

test("visionOS raises the hit region minimum to 60 pt", () => {
  const code = 'Button { x() } label: { Image(systemName: "plus") }.frame(width: 50, height: 50)';
  assert.ok(!scanText(code, ".swift").some((f) => f.rule === "swiftui-small-target"));
  assert.ok(scanText(code, ".swift", { platforms: ["visionos"] }).some((f) => f.rule === "swiftui-small-target"));
});

test("a finding about an attribute points to the line of the attribute", () => {
  assert.equal(scanText("<Button\n  type=\"submit\"\n  disabled={!isValid}\n>\n  Save\n</Button>", ".tsx").find((f) => f.rule === "disabled-submit").line, 3);
});

test("findings carry the right line number", () => {
  const f = scanText("<html lang=\"en\">\n<body>\n<img src=\"a.png\">\n</body>", ".html");
  assert.equal(f.find((x) => x.rule === "img-missing-alt").line, 3);
});

test("platform detection reads project files", () => {
  const root = mkdtempSync(join(tmpdir(), "uxg-plat-"));
  writeFileSync(join(root, "package.json"), JSON.stringify({ dependencies: { "react-native": "0.80.0" } }));
  mkdirSync(join(root, "android", "app"), { recursive: true });
  writeFileSync(join(root, "android", "app", "build.gradle.kts"), 'plugins { id("com.android.application") }\ndependencies { implementation("androidx.xr.compose:compose:1.0.0") }');
  mkdirSync(join(root, "Vision"), { recursive: true });
  writeFileSync(join(root, "Vision", "App.swift"), "import SwiftUI\nstruct A: App { var body: some Scene { ImmersiveSpace(id: \"x\") { RealityView { _ in } } } }");
  const keys = detectPlatforms(root).map((p) => p.key);
  for (const k of ["reactnative", "ios", "android", "androidxr", "visionos"]) assert.ok(keys.includes(k), `missing ${k} in ${keys}`);
});

test("scan --fail-on sets the exit code for CI", () => {
  const root = mkdtempSync(join(tmpdir(), "uxg-fail-"));
  writeFileSync(join(root, "a.html"), '<html lang="en"><body><h1>A</h1><h3>B</h3></body></html>'); // one low finding
  const scan = (...args) => spawnSync(process.execPath, [CLI, "scan", root, ...args], { encoding: "utf8" });
  assert.equal(scan().status, 0, "without the flag findings never fail");
  assert.equal(scan("--fail-on", "low").status, 1);
  assert.equal(scan("--fail-on", "high").status, 0);
  assert.equal(scan("--fail-on", "high", "--json").status, 0);
  assert.equal(scan("--fail-on", "low", "--json").status, 1);
  assert.equal(scan("--fail-on", "low", "--min", "high").status, 2, "a level that is filtered out can never fail");
  assert.equal(scan("--fail-on", "urgent").status, 2);
});

test("a skipped heading level is reported as good practice, not as a WCAG failure", () => {
  const [f] = scanText("<h1>A</h1><h3>B</h3>", ".html").filter((x) => x.rule === "heading-level-skip");
  assert.match(f.principle, /not a WCAG failure/);
});

test("scan refuses a second folder instead of skipping it", () => {
  const root = mkdtempSync(join(tmpdir(), "uxg-two-"));
  const r = spawnSync(process.execPath, [CLI, "scan", root, root, "--fail-on", "high"], { encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /one folder/);
});
