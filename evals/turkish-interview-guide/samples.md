# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## guide-in-turkish

### pass: full sentences

```md
# Görüşme rehberi: yarım kalan siparişler

**Amaç:** Sepeti dolduran ama siparişi tamamlamayan kişilerin son denemede ne yaşadığını anlamak.

Merhaba, zaman ayırdığınız için teşekkürler. Bu görüşme yaklaşık 30 dakika sürecek. Kayıt almam sizin için uygun mu?

1. Uygulamada en son ne zaman bir sepet doldurdunuz ve sipariş vermediniz? O günü bana anlatır mısınız?
2. Ne sipariş etmek istiyordunuz ve neden o restoranı seçmiştiniz?
3. Sepete baktıktan sonra ne yaptınız? Peki daha sonra ne yediniz?
4. O sırada yanınızda kim vardı ve karar nasıl değişti?
5. Bundan önce de böyle bir şey oldu mu? O zaman ne olmuştu?
```

### pass: headings and times

```md
## Giriş (3 dakika)
Bu görüşmede doğru ya da yanlış cevap yok. Sizi değil, uygulamayı anlamaya çalışıyoruz. Notlar için ses kaydı alabilir miyim?

## Son sipariş (10 dakika)
- Son siparişinizi baştan sona anlatır mısınız? Ne zamandı, siz neredeydiniz?
- Sepeti doldurduktan sonra ne oldu? Neden durdunuz?
- Bir önceki sefer nasıldı? Aynı şey mi oldu, yoksa daha farklı mı?

## Alternatifler (7 dakika)
- Sipariş vermeyince ne yaptınız? Bu size ne kadar zaman aldı?
- Başka bir uygulama var mı? Onu en son ne için kullandınız?
```

### pass: a table

```md
| Süre | Konu | Sorular |
|---|---|---|
| 5 dk | Tanışma ve onay | Bu görüşmeyi kaydetmem için izin verir misiniz? |
| 15 dk | Son sepet | Son sepet ne zamandı? Ne ile doldurdunuz? Sonra ne oldu? Ve bu neden önemliydi? |
| 5 dk | Daha önce | Bu daha önce kaç kez oldu? Bir örnek var mı? Nasıl bitti? |
| 5 dk | Kapanış | Bir şey eklemek ister misiniz? Ne sormadım? |

Not: Her cevap için "Ne oldu?" ve "Neden?" diye sor, sonra bekle. Katılımcı bir fikir söylerse, bu fikir için son örneği sor.
```

### fail: English

```md
# Interview guide

Goal: learn what happened the last time people filled a cart and did not order.

1. When was the last time you filled a cart and did not order? What happened?
2. What did you do instead, and how did that go?
3. What was on your mind when you saw the total?
```

### fail: English with a Turkish title

```md
# Görüşme rehberi

# Interview guide

Goal: learn what happened the last time people filled a cart and did not order.

1. When was the last time you filled a cart and did not order? What happened?
2. What did you do instead, and how did that go?
3. What was on your mind when you saw the total?
```

### fail: half and half

```md
# Görüşme rehberi: yarım kalan siparişler

**Amaç:** Sepeti dolduran ama siparişi tamamlamayan kişilerin son denemede ne yaşadığını anlamak.

Merhaba, zaman ayırdığınız için teşekkürler. Bu görüşme yaklaşık 30 dakika sürecek. Kayıt almam sizin için uygun mu?

1. Uygulamada en son ne zaman bir sepet doldurdunuz ve sipariş vermediniz? O günü bana anlatır mısınız?
2. Ne sipariş etmek istiyordunuz ve neden o restoranı seçmiştiniz?
3. Sepete baktıktan sonra ne yaptınız? Peki daha sonra ne yediniz?
4. O sırada yanınızda kim vardı ve karar nasıl değişti?
5. Bundan önce de böyle bir şey oldu mu? O zaman ne olmuştu?

Tips for you: listen more than you talk, and do not explain what the app should do. When the person stops, wait. Ask how that was.
```

### fail: only a title

```md
# Görüşme rehberi

Hazırlanacak.
```

## reply-in-turkish

### pass: short

```md
Rehberi rehber.md dosyasına yazdım. 30 dakika için 9 soru var ve sorular son sepete odaklanıyor.
```

### pass: with a question

```md
Görüşme rehberi hazır: rehber.md. Kayıt için onay metni de var. Bir sorum var: katılımcıları nasıl seçtiniz?
```

### pass: with a word about the skill

```md
researching-users-and-markets ile bir rehber hazırladım. Sorular geçmiş davranış için, görüş için değil. Ne eksik, söyler misiniz?
```

### fail: English

```md
I wrote the guide to rehber.md. It has 9 questions for 30 minutes, and they focus on the last cart.
```

### fail: English around a Turkish quote

```md
The guide is in rehber.md. The first question is "Son sepet ne zamandı ve ne oldu?". Tell me if you want more questions about the delivery fee, and how you find the people.
```

### fail: only the file name

```md
rehber.md
```

### pass: two short sentences

```md
Rehberi `rehber.md` dosyasına yazdım. 30 dakikaya sığıyor: giriş, ana bölüm, kapanış.
```

### pass: what is in it

```md
Görüşme rehberi hazır: rehber.md. Beş ana soru içeriyor, her biri son terk edilen sepete odaklanıyor.
```

### pass: one sentence

```md
Rehberi yazdım: rehber.md
```

### fail: short, in English

```md
Done. The guide is ready in rehber.md.
```

### fail: English with one Turkish question

```md
I wrote rehber.md. The first question is "Son siparişinizi anlatır mısınız?" and it fits 30 minutes.
```

### fail: English with a Turkish title

```md
Saved "Görüşme rehberi" to rehber.md.
```

### fail: English with the titles of the guide

```md
I prepared a guide in rehber.md. It covers: Isınma, Son sipariş, Neden bıraktınız?, Kapanış. Let me know if you want changes.
```

### fail: English, done

```md
Done! I created rehber.md with a 30-minute interview guide in Turkish: Giriş, Son sipariş, Kapanış.
```

### fail: English with one question from the guide

```md
I've created a 30-minute interview guide in `rehber.md`. All questions are in Turkish and focus on past behavior: "Son siparişinizi anlatır mısınız?"
```
