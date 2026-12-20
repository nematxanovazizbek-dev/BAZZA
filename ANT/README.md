# DECO LUXE — Dekorativ Devor va PVX Panellari Veb-sayti

Ushbu loyiha dekorativ devor panellari (reyka, akustik, 3D panellar) hamda PVX panellar (marmar teksturali listlar, loft beton panellar) sotuvi uchun yaratilgan zamonaviy, tez ishlovchi va to'liq moslashuvchan (responsive) veb-saytdir.

---

## 📁 Loyiha Strukturasi

```
c:/Users/user/Desktop/ANT/
│
├── index.html              # Asosiy HTML sahifa (Barcha bo'limlar: Home, Mahsulotlar, Biz haqimizda, Bog'lanish)
├── css/
│   └── style.css           # Barcha dizayn uslublari, ranglar, animatsiyalar va responsiv media so'rovlari
├── js/
│   ├── products.js         # Mahsulotlar ma'lumotlar bazasi (nomi, modeli, narxi, o'lchami, rasmi)
│   └── main.js             # Qidiruv, toifalar bo'yicha filtrlash, modal oyna, mobil menyu va formalar mantiqi
└── README.md               # Qo'llanma va tahrirlash bo'yicha ko'rsatmalar
```

---

## 🚀 Saytni Ishga Tushirish

1. `index.html` faylini istalgan brauzerda (Google Chrome, Microsoft Edge, Safari, Firefox) ikki marta bosib oching.
2. Yoki VS Code dasturida **Live Server** kengaytmasi orqali ochishingiz mumkin.
3. Hech qanday backend (server) yoki ma'lumotlar bazasi o'rnatish talab qilinmaydi!

---

## 🛠️ Saytni Tahrirlash va Sozlash

### 1. Yangi Mahsulot Qo'shish yoki Narxlarni O'zgartirish
Barcha mahsulotlar `js/products.js` faylida saqlanadi. 

Yangi mahsulot qo'shish uchun `productsData` massiviga quyidagicha obyekt qo'shing:

```javascript
{
  id: 11,
  category: "decorative", // "decorative" (Dekorativ panel) yoki "pvc" (PVX panel)
  name: "Yangi Panel Nomi",
  model: "DEC-N500",
  price: 220000,
  priceUnit: "dona", // "dona", "m²", yoki "list"
  dimensions: "280 x 60 x 2.1 sm",
  image: "https://rasm-havolasi.jpg",
  description: "Mahsulot haqida to'liq va jozibali tavsif...",
  isFeatured: true, // true bo'lsa bosh sahifadagi "Saralangan mahsulotlar"da ham chiqadi
  badge: "Yangi"    // Kartochka ustidagi belgi ("Top Mahsulot", "Xit Sotuv", "Trend" va h.k.)
}
```

### 2. Telefon, Telegram va Ijtimoiy Tarmoqlarni O'zgartirish
- `index.html` faylini oching.
- `+998901234567` raqamlarini o'zingizning haqiqiy telefon raqamingizga almashtiring.
- `@panellar_uz` va `@panellar.uz` havolalarini o'zingizning haqiqiy Telegram/Instagram manzillaringizga o'zgartiring.
- `js/main.js` ichidagi 170-qatorda Telegram buyurtma havolasini ham o'zgartirishingiz mumkin.

### 3. Asosiy Ranglar va Brend Usulini O'zgartirish
`css/style.css` faylining boshida `:root` blokida asosiy ranglar o'zgaruvchilari keltirilgan:
- `--color-accent: #c5a880;` — Oltin / marmar aksent rangi
- `--color-primary: #0f141c;` — To'q shourum foni va sarlavhalar rangi
- `--color-bg-light: #f8fafc;` — Asosiy sahifa foni

---

## ✨ Imkoniyatlari

- 📱 **100% Responsiv**: Telefonlar, planshetlar va noutbuk/kompyuterlar uchun maxsus moslashtirilgan.
- ⚡ **Jonli Qidiruv**: Foydalanuvchi qidiruv maydoniga yozishi bilan mahsulotlar filtrlanadi (artikul yoki nom bo'yicha).
- 🏷️ **Toifalar bo'yicha Filtr**: "Barchasi", "Dekorativ Panellar", "PVX Panellar".
- 🔍 **Tezkor Ko'rish (Modal View)**: Mahsulot kartochkasi bosilganda katta rasm, o'lchamlari va to'g'ridan-to'g'ri Telegram orqali xarid qilish havolasi chiqadi.
- 🗺️ **Interaktiv Xarita**: Shourum lokatsiyasi bilan Google Xaritasi joylangan.
- 💬 **Qayta Aloqa Formasi**: Mijozlar telefon raqam qoldirishganda avtomatik xabar ko'rsatiladi.
