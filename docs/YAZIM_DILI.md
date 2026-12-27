# Yazım dili: kurumsal anlatım

Bu kurallar web sitesinin bütün metinleri, Yardım makaleleri (`docs/user-guide/tr`) ve
uygulamadaki "?" bilgi sayfaları için bağlayıcıdır (2 Aralık 2026). Uygulamanın düğme, menü ve
uyarı metinleri bu kuralın kapsamında değildir.

## Cümle

- Kurumsal dil ve tam yüklem kullanılır: *-dır*, *-mıştır*, *-maktadır*. Yarım cümle yazılmaz.
- Okura "sen" ya da "siz" diye seslenilmez; anlatım edilgen ya da genel öznelidir
  (*"Kart silinmektedir"*, *"Adayların … bulunması gerekmektedir"*).
- Kurgu sahne ve *"hepimiz tanırız"* türü anlatım kullanılmaz.
- Espri ve sohbet dili kullanılmaz.
- Samimi birinci çoğul kullanılmaz: *"bulamadık"* yerine *"rastlanmamıştır"* yazılır.
- Sıkıştırılmış vecize cümle kurulmaz; gündelik, açık anlatım kullanılır. Örnek: *"Yağlı
  ciltlerdeki asıl problem ciltteki yağın fazla olmasıdır; bunun su ile bir bağlantısı yoktur."*
- Kesik kesik cümle kurulmaz. Bağlı bilgiler bağlaçla ya da tek cümlede verilir ve her cümle bir
  öncekinin bağlamında durur.
- *"Bu konudaki"* gibi geriye gönderme yapılmaz; konu cümlede yeniden söylenir.
- *"Forum"* denmez. Kalıp şudur: *"İnternetteki yaygın inanışlar şu şekildedir: …"*

## Tekrar

- Her bölümün tek bir işi vardır.
- *"Özetle…"* diye başlayan toparlama paragrafı konmaz.
- Aynı örnek ya da sayı yazıda bir kez geçer.
- Her cümle için şu sorulur: *"Bu cümle çıkarsa okur bir bilgi kaybeder mi?"* Kaybetmiyorsa
  cümle çıkarılır.

## Kaynak

- Gövdede kurum adı ve araştırma ayrıntısı (katılımcı sayısı, süre gibi) geçmez; kurum adı
  yalnızca Kaynaklar listesinde yer alır.
- Her kaynak indirilir ve atıflı her cümle kaynağın metniyle karşılaştırılır. Cümle kaynağın
  söylediğinden fazlasını söylemez.
- Kaynak yoksa bu açıkça yazılır: *"… gösteren güvenilir bir kanıta rastlanmamıştır."*
- Uygulamanın kendi davranışını anlatan cümlenin kaynağı uygulamanın kodudur; cümle kodun
  yaptığından fazlasını söylemez.

## İstisna: plan asistanı

`/calisma-plani/` sayfasındaki “Çalışmanı şimdi planla” bölümünde
(`website/src/components/planner/PlanAssistant.astro`, `website/src/scripts/planAssistant.ts`) ayı okura “sen” diye seslenir ve *-yor* / geniş zaman
kullanır. Site sahibi bu dili 5 Aralık 2026’da, kurumsal sürümle yan yana görerek seçmiştir.
İstisna yalnız bu bölüm içindir; aynı sayfanın geri kalanı ve bütün site kurumsal dilde kalır.
(Bölüm 27 Aralık 2026’ya kadar ana sayfadaydı.)

## Sahibin sabitlediği cümleler

Aşağıdaki cümleler site sahibinin kelimesi kelimesine belirlediği metindir. Yukarıdaki kurallara
uymasalar da (birinci çoğul, -yor eki) değiştirilmez, kısaltılmaz ve yeniden yazılmaz.
`website/scripts/verify-site.mjs` bu cümleleri denetler; değişirse site denetimi başarısız olur.
Değişiklik yalnızca site sahibinin açık isteğiyle yapılır.

- Ana sayfa, çıkmış soru bölümünün başlığı: *"Çıkmış sorulardaki performansımız"*
- *"TUS çıkmış sorularında çıkan konuların ortalama {oran}’sini başarıyla karşılıyoruz."*
- *"Son 6 TUS’taki (2024/1–2026/2) {soru} sorunun {konu kapsamı} tanesinin konusu kartlarda geçmektedir."* (6 Aralık 2026’da sahibinin onayıyla bu biçime getirildi.)
- *"TusAnkim, hesap açılmadan kullanılabilmektedir; bütün cihazlarda senkronizasyon için hesap
  oluşturulması tavsiye edilir."*

