// Narrow, sourced editorial corrections to website examples. Catalogue data is
// unchanged. Record original wording and decisions in docs/claims/medical-atomic.jsonl.
// Fail if the expected source wording changes, so a later package is re-reviewed.
function replaceOnce(parts, before, after) {
  let matches = 0;
  const edited = parts.map((part) => {
    const key = part.type === 'cloze' ? 'answer' : 'value';
    if (!part[key].includes(before)) return part;
    matches += 1;
    return { ...part, [key]: part[key].replace(before, after) };
  });
  if (matches !== 1) throw new Error(`Demo source wording changed; re-review: ${before}`);
  return edited;
}

export function reviewedDemoContent(qid, parts, extra) {
  switch (qid) {
    case '2026/2-T005':
      // Adult MRI series: https://pubmed.ncbi.nlm.nih.gov/23515954/
      parts = replaceOnce(parts, "Dura mater ve arachnoid mater spinalis'in sonlandığı vertebra seviyesi:",
        "Erişkinde dura mater ve arachnoid mater spinalis'in tipik sonlanma seviyesi:");
      parts = replaceOnce(parts, ' vertebra seviyesinde sonlanır', ' vertebra düzeyi (bireysel değişkenlik vardır)');
      extra = 'Erişkin MR çalışmalarında sonlanma seviyesi değişkendir; S2 tipik düzeydir.';
      break;
    case '2025/2-T002':
      // AAOS distinguishes CC tearing in severe injuries from milder AC injuries.
      // https://www.orthoinfo.org/bodypart/shoulder/shoulder-separation/
      if (extra !== 'Özellikle trapezoid parça etkilenebilir.') throw new Error('AC demo Extra changed; re-review');
      extra = 'Yaralanmanın kapsamı mekanizma ve şiddete bağlıdır; her AC yaralanmasında korakoklaviküler bağ tamamen kopmaz.';
      break;
    case '2026/1-T001':
      // Dynamic arch support is supported; no universal muscle ranking was shown.
      // https://pubmed.ncbi.nlm.nih.gov/22749639/
      parts = replaceOnce(parts, 'Longitudinal ayak arkını destekleyen en önemli kas',
        'Medial longitudinal ayak arkını destekleyen önemli bir kas');
      break;
    case '2026/2-T025':
      // https://www.ncbi.nlm.nih.gov/sites/books/NBK341/?report=reader (Basic Science)
      if (extra !== 'Sağ kalbe venöz dönüşün artmasıyla pulmoner kapak geç kapanır; S2 çiftleşir.') throw new Error('P2 demo Extra changed; re-review');
      extra = 'Normal fizyolojide inspiryumda pulmoner vasküler empedans ve venöz dönüşteki değişiklikler sağ ventrikül ejeksiyonunu uzatır; P2 gecikir ve fizyolojik S2 çiftleşmesi genişler.';
      break;
    case '2026/1-T028':
      // Keep the exponent visible after the source <sup> markup is stripped.
      // https://openstax.org/books/college-physics-2e/pages/12-4-viscosity-and-laminar-flow-poiseuilles-law
      parts = replaceOnce(parts, '(π · r4)', '(π · r⁴)');
      extra += ' İdeal model: sabit yarıçaplı bir boruda laminer akım. Gerçek damar ağının bütün davranışını tek başına açıklamaz.';
      break;
    case '2026/2-T033':
      // https://reactome.org/content/detail/R-HSA-73621
      if (extra !== '') throw new Error('Pyrimidine demo Extra changed; re-review');
      extra = 'Çok basamaklı yıkım yolunun ürün özeti; tek bir enzim reaksiyonu değildir. Sitozinli nükleotitler sitidin/üridin yolu üzerinden urasil yıkımına katılır.';
      break;
    case '2026/2-T041':
      // https://www.ncbi.nlm.nih.gov/sites/books/NBK1207/ (Skin Biopsy)
      parts = replaceOnce(parts, 'Cilt biyopsisiyle tanı konabilen nefrit',
        'Seçilmiş X’e bağlı olgularda cilt biyopsisiyle tanısı desteklenebilen nefrit');
      parts = replaceOnce(parts, ' boyanması yok', ' boyanması kaybolabilir');
      if (extra !== "Bulgu X'e bağlı (COL4A5) formda görülür; kadın taşıyıcılarda mozaik boyanma olur, otozomal formlarda cilt biyopsisi normaldir.") throw new Error('Alport demo Extra changed; re-review');
      extra = 'Bazı X’e bağlı olgularda cilt alfa-5 boyanması normal kalır; kadınlarda kesintili/mozaik boyanma görülebilir. Otozomal formlarda cilt alfa-5 boyanması normaldir. Genetik test mümkün değil ve böbrek biyopsisi kontrendikeyse cilt incelemesi düşünülebilir.';
      break;
    case '2025/1-T032':
      // https://pubmed.ncbi.nlm.nih.gov/35848379/ and PMC10300397
      parts = replaceOnce(parts, ' hipersensitivite reaksiyonu özellikleri taşır ama hastaların yaklaşık yarısında öncesinde duyarlanma ',
        ' hipersensitivite özellikleri taşıyabilir; sistemik alerji testleri bazı hastalarda duyarlanmayı ');
      parts = replaceOnce(parts, 'gösterilemez', 'göstermeyebilir');
      if (extra !== 'IgE aracılı (tip 1) reaksiyona Th2 lenfosit aracılı (tip 4) inflamasyon eşlik eder; hastaların yaklaşık yarısında deri prik testi ve spesifik IgE negatiftir.') throw new Error('VKC demo Extra changed; re-review');
      extra = 'IgE ilişkili ve T-hücresel inflamasyon yolları birlikte rol oynar. Negatif sistemik testler gözde lokal IgE üretimini dışlamaz; duyarlanma oranları çalışmaya ve test yöntemine göre değişir.';
      break;
    case '2026/2-T050':
      // FDA BAM ch16 and https://journals.asm.org/doi/10.1128/jcm.12.4.617-619.1980
      if (extra !== '') throw new Error('C. perfringens demo Extra changed; re-review');
      extra = 'Tipik laboratuvar özellikleridir; suş ve test koşullarına göre değişebilir. Bu özelliklerden biri tek başına kesin tür tanısı sağlamaz.';
      break;
    case '2024/2-T054':
      // https://www.nice.org.uk/guidance/ng184/chapter/Recommendations
      parts = replaceOnce(parts, 'İnsan ve hayvan ısırıklarında (Eikenella, Pasteurella) ampirik ilk seçenek antibiyotik profilaksisi ve tedavisi:',
        'Antibiyotik endikasyonu olan, penisilin alerjisi bulunmayan erişkinde insan ve geleneksel evcil hayvan ısırıkları için ilk seçenek oral antibiyotik:');
      if (extra !== 'İnsan ısırığında Eikenella corrodens, kedi ve köpek ısırığında Pasteurella multocida etkenleri hedeflenir.') throw new Error('Bite demo Extra changed; re-review');
      extra += ' Her ısırıkta profilaksi gerekmez; yara özellikleri ve hastanın durumu değerlendirilir. Ağır enfeksiyon, yaş ve alerji tedavi seçimini değiştirebilir.';
      break;
    case '2026/2-T067':
      // WHO Blue Books lists additional entities in this group.
      // https://whobluebooks.iarc.who.int/structures/urinary-and-male-genital-tumours/
      parts = replaceOnce(parts, 'GCNIS) zemininden gelişmeyen testis tümörleri (3)',
        'GCNIS) ile ilişkili olmayan testis tümörlerine örnekler');
      if (extra !== '') throw new Error('GCNIS demo Extra changed; re-review');
      extra = 'Üç örnek, grubun tamamı değildir. WHO sınıflamasında prepubertal tip testiküler nöroendokrin tümör ve mikst teratom/yolk sac tümörü de bu gruptadır.';
      break;
    case '2024/2-T068':
      // https://www.nice.org.uk/guidance/ng158/chapter/Recommendations (Table 2)
      parts = replaceOnce(parts, 'Pulmoner emboli Wells skorlaması', 'Pulmoner emboli için iki düzeyli Wells skorlaması');
      parts = replaceOnce(parts, ' öyküsü 1,5 / ', ' (son 4 haftada cerrahi veya 3 günden uzun immobilizasyon) 1,5 / ');
      parts = replaceOnce(parts, ' varlığı 1)', ' (tedavi altında, son 6 ayda tedavi edilmiş veya palyatif) 1)');
      if (extra !== '> 4 → PE olası (yüksek risk) → doğrudan BT anjiyografi; ≤ 4 → D-dimer') throw new Error('Wells demo Extra changed; re-review');
      extra = '> 4: PE olası; uygunsa gecikmeden BT pulmoner anjiyografi. ≤ 4: PE olası değil; D-dimer ile değerlendirme. Kontrast alerjisi, ağır böbrek yetmezliği veya ışınlanma riski alternatif görüntüleme gerektirebilir. Bu, iki düzeyli klinik olasılık sınıflamasıdır.';
      break;
    case '2024/1-T065':
      // https://easlcampus.eu/sites/default/files/2025-05/EASL_CPGs_on_the_management_of_AIH.pdf (p4)
      parts = replaceOnce(parts, 'Otoimmün hepatit tipleri ve karakteristik otoantikorlar',
        'Otoimmün hepatitin tarihsel serolojik tipleri ve ilişkili otoantikorlar');
      parts = replaceOnce(parts, 'ANA ve ASMA', 'ANA ve/veya ASMA');
      if (extra !== 'Tip 1 erişkinde (ANA, ASMA), tip 2 çocuklarda (anti-LKM-1) daha sıktır.') throw new Error('AIH demo Extra changed; re-review');
      extra = 'Tarihsel tip 2 daha çok genç yaşlarda görülür; yaş veya tek antikor tanıyı tek başına belirlemez. EASL 2025, erişkinde antikor profiline göre alt tiplemeyi önermemektedir.';
      break;
    case '2026/2-T094':
      // DailyMed aztreonam, polymyxin B and gentamicin microbiology sections.
      parts = replaceOnce(parts, 'Esas olarak Gram negatif aerob basillere etkili antibiyotikler (3)',
        'Gram negatif aerob basillere etkili ilaç ve sınıflarına örnekler');
      if (extra !== '') throw new Error('Antibiotic spectrum demo Extra changed; re-review');
      extra = 'Liste bütün seçenekleri kapsamaz; etki mikroorganizma ve duyarlılığa bağlıdır. Aminoglikozidlerin spektrumu Gram negatiflerle sınırlı değildir; örneğin gentamisin bazı stafilokoklara da etkilidir. Polimiksin B için Proteus grubu gibi dirençli etkenler vardır.';
      break;
    case '2026/2-K004':
      // CDC NIOSH silica symptoms; OSHA 1910.1053 App B §1.3.1/1.4.5.
      parts = replaceOnce(parts, 'tüberküloz, mantar', 'tüberküloz');
      parts = replaceOnce(parts, ' enfeksiyonlarının sıklığı artar', ' riski artar');
      if (extra !== '') throw new Error('Silicosis demo Extra changed; re-review');
      extra = 'Silika maruziyeti ve silikozis tüberküloz riskini artırır. OSHA, özellikle akut ve hızlanmış silikoziste fungal süperenfeksiyon riskini de belirtir; bütün mantar enfeksiyonları için tek bir sıklık artışı oranı verilmez.';
      break;
    case '2026/1-K035':
      // Primary cases: PMID 1265934; PMC1924715. Resolution is not guaranteed.
      if (extra !== 'Paraneoplastik bir sendromdur (ALP yüksekliği, PT uzaması, hepatosplenomegali); nefrektomi sonrası düzelir.') throw new Error('Stauffer demo Extra changed; re-review');
      extra = 'Paraneoplastik bir sendromdur; ALP yüksekliği, PT uzaması ve hepatosplenomegali görülebilir. Tümör çıkarıldıktan sonra karaciğer bulguları düzelebilir; kalıcı veya tekrarlayan bozukluk ayrıca değerlendirilir.';
      break;
    case '2026/2-K037':
      // https://www.ncbi.nlm.nih.gov/sites/books/NBK1453/ (Suggestive Findings)
      parts = replaceOnce(parts, "X'e bağlı infantil agamaglobulinemi", "X'e bağlı agamaglobulinemi");
      parts = replaceOnce(parts, 'tanı koydurucu bulguları', 'şüphe uyandıran tipik bulguları');
      parts = replaceOnce(parts, ' / LAP ve splenomegali ', ' / Lenfoid doku ');
      parts = replaceOnce(parts, 'yok', 'azalmış');
      parts = replaceOnce(parts, ' / CD19-20 ', ' / CD19+ / CD20+ B hücre sayısı ');
      if (extra !== '') throw new Error('XLA demo Extra changed; re-review');
      extra = 'Bu bulgular tek başına kesin tanı koydurmaz. İmmünoglobulinler, B hücreleri ve uygun moleküler inceleme birlikte değerlendirilir; BTK varyantı tanıyı destekler. Mutlak LAP/splenomegali yokluğu tanı koşulu değildir.';
      break;
    case '2026/2-K075':
      // ACG 2025 diagnosis: symptoms, biopsy, evaluation of other causes.
      // https://gi.org/wp-content/uploads/2024/12/EOE-highlights.pdf
      parts = replaceOnce(parts, 'PPI tedavisine yanıtsız belirtiler + baryumlu grafide halkalı görünüm (kedi kuyruğunu andıran yuvarlak çizgiler):',
        'Özofagus belirtileri ve baryumlu grafide halkalı görünüm varsa düşünülebilecek hastalık:');
      if (extra !== '') throw new Error('EoE demo Extra changed; re-review');
      extra = 'Halkalanma tek başına tanı koydurmaz. Tanı; özofagus işlev bozukluğu belirtileri, biyopside en az 15 eozinofil/büyük büyütme alanı ve diğer nedenlerin değerlendirilmesine dayanır. PPI tedavisine yanıtsızlık tanı şartı değildir.';
      break;
    case '2026/2-K080':
      // ESGE 2020, Table 3 and main recommendations 1–2.
      // https://www.esge.com/assets/downloads/pdfs/guidelines/2019_a_1075_4080.pdf
      parts = replaceOnce(parts, 'ERCP sonrası pankreatitin risk faktörleri:', 'ERCP sonrası pankreatit risk faktörlerine örnekler (ESGE 2020):');
      parts = replaceOnce(parts, 'Fazla kontrast verilmesi', 'Pankreatik kanala kontrast enjeksiyonu');
      parts = replaceOnce(parts, 'Normal', 'Genişlememiş');
      parts = replaceOnce(parts, ' safra yolları', ' ekstrahepatik safra kanalı');
      if (extra !== 'Riski azaltmak için: Rektal indometazin Geçici pankreatik stent') throw new Error('ERCP demo Extra changed; re-review');
      extra = 'Kadın cinsiyet ve pankreatik enjeksiyon kesin; genç yaş ve genişlememiş ekstrahepatik safra kanalı olası risk faktörleri olarak sınıflanır. Kontrendikasyon yoksa rektal indometazin veya diklofenak; seçilmiş yüksek riskli hastada profilaktik pankreatik stent önerilir.';
      break;
    case '2026/2-K083':
      // https://www.ncbi.nlm.nih.gov/sites/books/NBK532314/ (Anatomy; History)
      parts = replaceOnce(parts, 'Hava yolundan ', 'Normal trakeobronşiyal ağaçtan ');
      parts = replaceOnce(parts, 'Doğrudan ', 'Sistemik arterden, sıklıkla ');
      parts = replaceOnce(parts, ' akciğer enfeksiyonlarına yol açar', ' akciğer enfeksiyonlarına yol açabilir');
      if (extra !== '') throw new Error('Sequestration demo Extra changed; re-review');
      extra = 'Besleyici damar aorta dışında başka sistemik arterlerden de çıkabilir. Tekrarlayan enfeksiyon özellikle intralobar tipte görülür; olgular belirtisiz de olabilir. Klinik bulgular tek başına tanı koydurmaz.';
      break;
    case '2026/2-K095':
      // Connolly 2013 PMID 23262929; independent 2023 cohort PMID 37563479.
      // A probability threshold is not a universal location/viability diagnosis.
      if (!extra.endsWith('Klasik diskriminatuar zon 1500–2000 mIU/mL olarak anılır.')) throw new Error('hCG demo Extra changed; re-review');
      extra = extra.replace('Klasik diskriminatuar zon 1500–2000 mIU/mL olarak anılır.', 'Eşik çalışmaya ve uygulama koşullarına göre değişebilir. İzlem klinik duruma göre planlanır; kötüleşen belirtiler acil değerlendirme gerektirir.');
      break;
    case '2026/1-K094':
      // FIGO 2018 §1, §4.1. Classification scope is nongestational AUB.
      // https://obgyn.onlinelibrary.wiley.com/doi/full/10.1002/ijgo.12666
      parts = replaceOnce(parts, 'Anormal uterin kanamanın (AUK) ',
        'Üreme çağında gebelikle ilişkili olmayan anormal uterin kanama: ');
      parts = replaceOnce(parts, ' sınıflaması\n\nP ', ' (FIGO 2018)\n\nP ');
      parts = replaceOnce(parts, ' (anovulasyon)', '');
      if (extra !== '') throw new Error('PALM demo Extra changed; re-review');
      extra = 'Birden fazla kategori birlikte bulunabilir; bu liste tek başına neden tanısı koydurmaz. N kategorisi 2018 revizyonunda “başka şekilde sınıflandırılmamış” olarak adlandırılır.';
      break;
    case '2025/2-K097':
      // https://www.nature.com/articles/s41574-023-00886-5 (Treatment; Surgery)
      parts = replaceOnce(parts, 'hiperprolaktinemide ilk tercih tedavi',
        'hiperprolaktinemide tercih edilen medikal tedavi');
      if (extra !== '') throw new Error('Prolactinoma demo Extra changed; re-review');
      extra = 'Tedavi tümörün özellikleri ve kişinin durumuna göre seçilir. Seçilmiş mikroprolaktinoma ve sınırlı makroprolaktinomada deneyimli merkezde cerrahi de ilk seçenek olarak görüşülebilir.';
      break;
    case '2026/1-T095':
      // https://www.accessdata.fda.gov/drugsatfda_docs/nda/2018/210496Orig1s000Approv.pdf
      parts = replaceOnce(parts, 'Mutant BRAF inhibitörleri (2)', 'Mutant BRAF inhibitörlerine örnekler');
      break;
    default:
      return { parts, extra };
  }
  return { parts, extra, editorialCorrection: true };
}
