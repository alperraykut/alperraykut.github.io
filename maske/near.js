// Son şans seçenekleri: her kelimenin en kolay karıştığı yakınları. Kelime listesinde olmaları gerekmez.
const T=`Lahmacun:Pide,Dürüm,Çiğ köfte,Gözleme,Kokoreç,Tantuni,Adana kebap,İçli köfte,Kıymalı börek
Sushi:Noodle,Ramen,Çin böreği,Maki,Somon ızgara,Karides,Poke,Tempura,Wasabi
Menemen:Omlet,Sucuklu yumurta,Çılbır,Sahanda yumurta,Kuymak,Şakşuka,Kavurma,Pastırmalı yumurta,Muhlama
Baklava:Künefe,Kadayıf,Şöbiyet,Revani,Tulumba,Şekerpare,Lokma,Katmer,Bülbül yuvası
Hamburger:Sandviç,Hot dog,Islak hamburger,Tost,Döner ekmek,Köfte ekmek,Tavuk burger,Patates kızartması,Wrap
Mantı:Tortellini,Ravioli,Erişte,Yaprak sarma,Hingal,Yüksük çorbası,Su böreği,İçli köfte,Kuskus
Dondurma:Milkshake,Muhallebi,Frozen yoğurt,Buzlaç,Sorbe,Waffle,Magnolia,Bici bici,Karsambaç
Midye dolma:Midye tava,Kokoreç,Kalamar,Balık ekmek,Karides güveç,İstiridye,Yaprak sarma,Söğüş,Biber dolması
Pizza:Pide,Kalzone,Focaccia,Lazanya,Makarna,Quiche,Peynirli tost,Ekmek üstü,Börek
İskender:Döner,Beyti,Adana kebap,Ali Nazik,Pideli köfte,Tantuni,Dürüm,Cağ kebabı,Hünkârbeğendi
Patlamış mısır:Haşlanmış mısır,Cips,Çekirdek,Leblebi,Pamuk şeker,Kuruyemiş,Kraker,Nachos,Mısır gevreği
Çorba:Kelle paça,Mercimek çorbası,Tarhana,İşkembe,Ezogelin,Güveç,Yayla çorbası,Et suyu,Sulu yemek
Simit:Açma,Poğaça,Galeta,Çatal,Halka tatlısı,Boyoz,Kruvasan,Donut,Pretzel
Makarna:Erişte,Noodle,Lazanya,Spagetti,Pilav,Ravioli,Şehriye,Kuskus,Mantı
Turşu:Zeytin,Salatalık,Lahana,Salça,Şalgam,Kornişon,Acı biber,Konserve,Kapari
Karpuz:Kavun,Çilek,Şeftali,Ananas,Nar,Üzüm,Kiraz,Hindistan cevizi,Balkabağı
Penguen:Fok,Martı,Pelikan,Ördek,Kutup ayısı,Mors,Albatros,Balıkçıl,Kaz
Zürafa:Zebra,Antilop,Gergedan,Lama,Deve kuşu,Ceylan,Fil,Su aygırı,Geyik
Kedi:Vaşak,Köpek,Kaplan,Tavşan,Hamster,Sincap,Gelincik,Çita,Panter
Ahtapot:Kalamar,Mürekkep balığı,Denizanası,Yengeç,Istakoz,Denizyıldızı,Vatoz,Karides,Denizkestanesi
Kaplumbağa:Salyangoz,Kertenkele,Timsah,Caretta,İguana,Yengeç,Tembel hayvan,Kurbağa,Armadillo
Horoz:Tavuk,Hindi,Tavus kuşu,Ördek,Kaz,Civciv,Bülbül,Güvercin,Sülün
Yarasa:Baykuş,Kuzgun,Uçan sincap,Fare,Gece kelebeği,Karga,Örümcek,Akrep,Ateş böceği
Deve:Lama,At,Eşek,Alpaka,Katır,Deve kuşu,Antilop,Boğa,Bufalo
Kirpi:Oklu kirpi,Köstebek,Sincap,Denizkestanesi,Fare,Armadillo,Porsuk,Hamster,Gelincik
Papağan:Muhabbet kuşu,Kanarya,Saka,Tukan,Karga,Bülbül,Flamingo,Maymun,Tavus kuşu
Köpek balığı:Orka,Balina,Yunus,Piranha,Vatoz,Timsah,Kılıç balığı,Müren,Barakuda
Bukalemun:İguana,Kertenkele,Geko,Yılan,Kurbağa,Ahtapot,Timsah,Semender,Peygamberdevesi
Arı:Eşek arısı,Kelebek,Karınca,Sinek,Uğur böceği,Sivrisinek,Çekirge,Yusufçuk,Ateş böceği
Tilki:Çakal,Kurt,Sansar,Porsuk,Vaşak,Köpek,Sincap,Gelincik,Rakun
Fil:Gergedan,Su aygırı,Mamut,Zürafa,Bufalo,Mors,Balina,Tapir,Boğa
Kanguru:Koala,Tavşan,Vallabi,Çekirge,Kurbağa,Deve kuşu,Lemur,Sincap,Dingo
Diş hekimi:Cerrah,Göz doktoru,Veteriner,Çocuk doktoru,Diş teknisyeni,Hemşire,Anestezi uzmanı,Cildiyeci,Kuaför
Pilot:Hostes,Kaptan,Astronot,Makinist,Hava kontrolörü,Paraşütçü,Otobüs şoförü,Asker,Uçak teknisyeni
Berber:Kuaför,Dövmeci,Terzi,Masör,Garson,Cildiyeci,Makyöz,Köpek kuaförü,Ayakkabı boyacısı
Hakem:Teknik direktör,Futbolcu,Gözlemci,Spiker,Antrenör,Hâkim,Trafik polisi,Çizgi hakemi,Saha komiseri
Garson:Barmen,Aşçı,Komi,Kurye,Kasiyer,Barista,Hostes,Otel görevlisi,Meyhaneci
Dedektif:Polis,Gazeteci,Savcı,Ajan,Komiser,Avukat,Kriminal uzmanı,Bekçi,Yazar
İtfaiyeci:Polis,Ambulans şoförü,Dağcı,Cankurtaran,Asker,Madenci,Paramedik,Orman görevlisi,Kaynakçı
Astronot:Pilot,Gökbilimci,Dalgıç,Paraşütçü,Fizikçi,Roket mühendisi,Kâşif,Test pilotu,Denizaltıcı
Öğretmen:Okul müdürü,Akademisyen,Kütüphaneci,Rehber,Antrenör,Anaokulu öğretmeni,Hademe,Yazar,Özel ders hocası
Sihirbaz:Palyaço,Hokkabaz,Akrobat,Komedyen,Falcı,Kumarbaz,Kuklacı,Hipnozcu,Oyuncu
Taksici:Otobüs şoförü,Kurye,Kamyoncu,Minibüsçü,Vale,Tren makinisti,Servis şoförü,Trafik polisi,Ambulans şoförü
Arkeolog:Tarihçi,Jeolog,Müzeci,Madenci,Antropolog,Restoratör,Antikacı,Mimar,Definci
Emlakçı:Müteahhit,Mimar,Galerici,Ev sahibi,Sigortacı,Nakliyeci,İç mimar,Kapıcı,Bankacı
Cerrah:Diş hekimi,Hemşire,Anestezi uzmanı,Veteriner,Terzi,Kasap,Acil doktoru,Kalp doktoru,Eczacı
Dalgıç:Yüzücü,Balıkçı,Cankurtaran,Denizaltıcı,Sörfçü,Kaptan,Astronot,Deniz biyoloğu,Su altı fotoğrafçısı
DJ:Şarkıcı,Davulcu,Dansçı,Barmen,Orkestra şefi,Radyocu,Ses teknisyeni,Gitarist,Piyanist
Hamam:Sauna,Kaplıca,Yüzme havuzu,Masaj salonu,Spa,Çamaşırhane,Banyo,Buhar odası,Plaj
Havaalanı:Otogar,Tren garı,Liman,Sınır kapısı,Metro,Uçak,Vapur iskelesi,Otel,Konsolosluk
Kütüphane:Kitapçı,Okul,Müze,Sınav salonu,Arşiv,Çalışma kafesi,Kırtasiye,Sahaf,Üniversite
Lunapark:Su parkı,Sirk,Panayır,Hayvanat bahçesi,Festival,Çocuk parkı,Oyun salonu,Fuar,Buz pateni pisti
Düğün salonu:Nikâh dairesi,Gazino,Otel balo salonu,Gece kulübü,Kır bahçesi,Restoran,Mezuniyet balosu,Konser salonu,Kına evi
Hastane:Eczane,Diş kliniği,Sağlık ocağı,Veteriner,Laboratuvar,Huzurevi,Acil servis,Doğumevi,Fizik tedavi merkezi
Plaj:Havuz,Ada,Su parkı,Tekne,Göl kenarı,Kumul,Sahil yolu,Liman,Kamp alanı
Tiyatro:Sinema,Opera,Konser salonu,Bale,Sirk,Stüdyo,Kukla gösterisi,Stand-up sahnesi,Film seti
Asansör:Yürüyen merdiven,Merdiven,Teleferik,Apartman girişi,Otopark,Soyunma kabini,Metro,Telefon kulübesi,Füniküler
Kapalıçarşı:Mısır Çarşısı,Alışveriş merkezi,Pazar yeri,Kuyumcu,Halıcı,Antikacı,Bit pazarı,Han,Hediyelikçi
Müze:Sanat galerisi,Saray,Antik kent,Kütüphane,Akvaryum,Türbe,Arkeolojik kazı,Anıt,Antikacı
Kuaför:Berber,Güzellik salonu,Spa,Manikürcü,Terzi,Gelin evi,Solaryum,Butik,Dövmeci
Spor salonu:Yüzme havuzu,Yoga stüdyosu,Stadyum,Boks salonu,Halı saha,Sauna,Dans okulu,Koşu parkuru,Tenis kortu
Hapishane:Kışla,Karakol,Mahkeme,Karantina,Yatılı okul,Manastır,Zindan,Kale,Sığınak
Metro:Tramvay,Tren garı,Otobüs durağı,Marmaray,Banliyö treni,Metrobüs,Alt geçit,Füniküler,Vapur iskelesi
Kamp alanı:Piknik alanı,Yayla,Dağ evi,Milli park,Karavan parkı,Çiftlik,Göl kenarı,Bungalov,Festival alanı
Buzdolabı:Derin dondurucu,Klima,Fırın,Bulaşık makinesi,Su sebili,Mutfak dolabı,Mikrodalga,Kiler,Soğuk hava deposu
Ütü:Buharlı temizleyici,Saç düzleştirici,Çamaşır makinesi,Ütü masası,Kurutma makinesi,Dikiş makinesi,Askı,Tost makinesi,Saç kurutma makinesi
Süpürge:Paspas,Faraş,Robot süpürge,Halı yıkama,Toz bezi,Saç kurutma makinesi,Çekpas,Hava temizleyici,Fırça
Ayna:Pencere,Çerçeve,Lavabo,Dolap kapağı,Cam masa,Makyaj masası,Tablo,Televizyon,Gözlük
Çaydanlık:Cezve,Semaver,Kettle,Termos,Kahve makinesi,Düdüklü tencere,Demlik,Sürahi,Fincan
Kumanda:Telefon,Oyun kolu,Televizyon,Anahtar,Hesap makinesi,Klavye,Radyo,Mouse,Kapı zili
Yastık:Yorgan,Battaniye,Kırlent,Minder,Yatak,Çarşaf,Peluş oyuncak,Nevresim,Koltuk
Çalar saat:Duvar saati,Telefon,Kol saati,Kapı zili,Radyo,Metronom,Takvim,Kum saati,Gece lambası
Merdiven:Asansör,Tabure,Korkuluk,İskele,Basamaklı sandalye,Balkon,Çatı,Rampa,Ranza
Terlik:Ayakkabı,Patik,Çorap,Sandalet,Panduf,Takunya,Paspas,Bot,Topuklu ayakkabı
Klima:Vantilatör,Kombi,Buzdolabı,Elektrikli soba,Hava temizleyici,Petek,Kalorifer,Yelpaze,Saç kurutma makinesi
Perde:Stor,Jaluzi,Masa örtüsü,Halı,Yorgan,Duş perdesi,Sineklik,Panjur,Duvar kâğıdı
Çamaşır makinesi:Kurutma makinesi,Bulaşık makinesi,Çamaşır sepeti,Leğen,Mikser,Süpürge,Çamaşır ipi,Kombi,Ütü
Şemsiye:Yağmurluk,Baston,Şapka,Çizme,Paraşüt,Güneş şemsiyesi,Eldiven,Tente,Çanta
Avize:Abajur,Lambader,Ampul,Mumluk,Aplik,Spot lamba,Vantilatör,Şamdan,Vitrin
Tost makinesi:Ekmek kızartma makinesi,Waffle makinesi,Mikrodalga,Mangal,Fırın,Ütü,Izgara,Tava,Airfryer
Futbol:Halı saha maçı,Hentbol,Rugby,Basketbol,Amerikan futbolu,Voleybol,Plaj futbolu,Çim hokeyi,Futsal
Satranç:Dama,Go,Tavla,Mangala,Briç,Sudoku,Stratego,Domino,Kelime oyunu
Tavla:Okey,Dama,Satranç,Domino,Kızma birader,Barbut,Batak,Mangala,Monopoly
Yüzme:Dalış,Su topu,Sörf,Kürek,Triatlon,Su altı hokeyi,Senkronize yüzme,Atlama,Yelken
Boks:Kickboks,Güreş,Karate,Judo,MMA,Tekvando,Eskrim,Muay Thai,Bilek güreşi
Okey:Tavla,Batak,Pişti,Domino,King,Mahjong,Konken,Briç,Remi
Kayak:Snowboard,Buz pateni,Kızak,Dağcılık,Buz hokeyi,Su kayağı,Paten,Kaykay,Kayakla atlama
Bowling:Bilardo,Curling,Petank,Golf,Langırt,Hentbol,Dart,Gülle atma,Mini golf
Saklambaç:Yakalamaca,Körebe,Ebelemece,İstop,Yakan top,Seksek,Köşe kapmaca,Mendil kapmaca,Evcilik
Basketbol:Voleybol,Hentbol,Futbol,Netbol,Su topu,Tenis,Sokak topu,Yakan top,Yüksek atlama
Yoga:Pilates,Meditasyon,Jimnastik,Tai chi,Bale,Esneme,Nefes terapisi,Aerobik,Reiki
Golf:Mini golf,Kriket,Beyzbol,Bilardo,Çim hokeyi,Okçuluk,Binicilik,Polo,Tenis
Güreş:Judo,Sumo,Boks,Bilek güreşi,Deve güreşi,Halat çekme,Halter,MMA,Aba güreşi
Bilardo:Snooker,Langırt,Bowling,Golf,Dart,Masa tenisi,Hava hokeyi,Okey,Satranç
Tenis:Badminton,Masa tenisi,Squash,Padel,Voleybol,Plaj tenisi,Golf,Kriket,Beyzbol
Dart:Okçuluk,Atıcılık,Bilardo,Bowling,Langırt,Halka atma,Bıçak atma,Paintball,Nişan oyunu
Paris:Roma,Lyon,Brüksel,Milano,Viyana,Prag,Londra,Cenevre,Barselona
Kapadokya:Pamukkale,Göbeklitepe,Nemrut,Mardin,Efes,Likya Yolu,Sümela,Petra,Afrodisias
Venedik:Amsterdam,Floransa,Roma,Brugge,Napoli,Verona,Milano,Halong Körfezi,Stockholm
Mısır:Fas,Ürdün,Tunus,Dubai,Sudan,Meksika,Petra,İran,Suriye
Londra:Dublin,Edinburgh,Manchester,Paris,Amsterdam,New York,Brüksel,Liverpool,Kopenhag
Antalya:Alanya,Bodrum,Marmaris,Side,Kemer,Fethiye,Mersin,Çeşme,Kuşadası
Hollanda:Belçika,Danimarka,Amsterdam,Almanya,İsviçre,Lüksemburg,İsveç,Norveç,Avusturya
Japonya:Çin,Güney Kore,Tayland,Vietnam,Tayvan,Singapur,Hong Kong,Tokyo,Endonezya
New York:Los Angeles,Chicago,Londra,Las Vegas,San Francisco,Toronto,Miami,Dubai,Boston
Pamukkale:Kapadokya,Afyon,Yalova,Efes,Salda Gölü,Hierapolis,Bursa,Tuz Gölü,Kızılcahamam
Brezilya:Arjantin,Meksika,Kolombiya,Küba,Portekiz,Peru,İspanya,Şili,Jamaika
Karadeniz:Trabzon,Rize,Ayder,Uzungöl,Artvin,Sinop,Abant,Batum,Kaçkarlar
İzlanda:Norveç,Finlandiya,Grönland,İsveç,İskoçya,Alaska,Danimarka,İrlanda,Sibirya
Bodrum:Çeşme,Marmaris,Alaçatı,Datça,Kaş,Kuşadası,Mykonos,Santorini,Fethiye
Roma:Floransa,Napoli,Atina,Milano,Vatikan,Venedik,Efes,Sicilya,Kudüs
Hindistan:Pakistan,Nepal,Sri Lanka,Bangladeş,Tayland,Endonezya,Mısır,İran,Çin
Kına gecesi:Düğün,Nişan,Bekârlığa veda,Söz kesme,Sünnet düğünü,Kız isteme,Gelin hamamı,Nikâh,Çeyiz serme
İlk buluşma:Kız isteme,Yıl dönümü,Evlilik teklifi,Sevgililer Günü,İş görüşmesi,Tanışma yemeği,Nişan,Görücü usulü,Barışma yemeği
Taşınma:Ev tadilatı,Bahar temizliği,Ev arama,Eve yerleşme,Göç,Yazlığa gitme,Eşya toplama,Tatil dönüşü,Depo boşaltma
Doğum günü:Yıl dönümü,Yılbaşı,Baby shower,Anneler Günü,Mezuniyet,Diş buğdayı,Sünnet düğünü,Sevgililer Günü,Veda partisi
Maç izlemek:Maça gitmek,Halı saha maçı,Dizi izlemek,Konsere gitmek,Sinemaya gitmek,Derbi günü,Eurovision gecesi,Seçim gecesi,Konsol oynamak
İş görüşmesi:İlk iş günü,Terfi görüşmesi,Sözlü sınav,Vize görüşmesi,Sunum yapmak,Staj başvurusu,İstifa,Maaş pazarlığı,Veli toplantısı
Elektrik kesintisi:Su kesintisi,İnternet kesintisi,Fırtına,Asansörde kalmak,Mum ışığında yemek,Sigorta atması,Kar tatili,Kamp gecesi,Doğal gaz kesintisi
Diyet:Spora başlamak,Oruç,Sigarayı bırakmak,Detoks,Yaza hazırlık,Yeni yıl kararı,Vejetaryen olmak,Koşuya başlamak,Check-up
Yılbaşı:Noel,Doğum günü,Bayram,Cadılar Bayramı,Sevgililer Günü,Kar tatili,Yıl dönümü,Ofis partisi,Hıdırellez
Bayram ziyareti:Akraba ziyareti,Ev oturması,Kız isteme,Hasta ziyareti,İftar daveti,Köy ziyareti,Sünnet düğünü,Bebek görme,El öpme
Askere uğurlama:Gelin alma,Hacı uğurlama,Sünnet konvoyu,Şampiyonluk kutlaması,Üniversiteye uğurlama,Havaalanı vedası,Terhis,Yemin töreni,Düğün konvoyu
Mezuniyet:Okulun ilk günü,Karne günü,Yemin töreni,Balo,Diploma töreni,Ödül töreni,Terfi,Emeklilik,Üniversite sınavı
Ehliyet sınavı:Üniversite sınavı,Direksiyon dersi,İlk araba,Trafik cezası,Araç muayenesi,Park etmek,Sözlü sınav,Motosiklet kursu,Yazılı sınav
Evlilik teklifi:Nişan,Nikâh,Kız isteme,Yıl dönümü,Söz kesme,Sevgililer Günü,İlk buluşma,Balayı,Doğum günü sürprizi
Altın günü:Ev oturması,Kına gecesi,Beş çayı,Baby shower,Doğum günü,Komşu ziyareti,İftar daveti,Mevlit,Okey gecesi
Uçak yolculuğu:Otobüs yolculuğu,Tren yolculuğu,Gemi yolculuğu,Balon turu,Yamaç paraşütü,Helikopter turu,Feribot yolculuğu,Bavul hazırlamak,Uzay yolculuğu`;
export const NEAR=Object.fromEntries(T.split("\n").map(l=>{const[w,n]=l.split(":");return[w,n.split(",")]}));
