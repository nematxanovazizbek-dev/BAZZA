/**
 * BOZOR - Dekorativ va PVX Panellar Boshqaruv Tizimi
 * Store / Ma'lumotlar Boshqaruvi va LocalStorage
 */

const STORAGE_KEYS = {
    PRODUCTS: 'bozor_products',
    SALES: 'bozor_sales',
    CUSTOMERS: 'bozor_customers',
    SUPPLIERS: 'bozor_suppliers',
    EXPENSES: 'bozor_expenses',
    SETTINGS: 'bozor_settings',
    DEBTS: 'bozor_debts',
    DEBT_PAYMENTS: 'bozor_debt_payments',
    RETURNS: 'bozor_returns',
    CATEGORIES: 'bozor_categories',
    INITIALIZED: 'bozor_initialized_v1',
    RECEIPT_COUNTER: 'bozor_receipt_counter_v1',
    MIGRATION_VERSION: 'bozor_migration_v1',
    MIGRATION_V2: 'bozor_migration_v2',
    MIGRATION_M2: 'bozor_migration_m2_v1',
    PRODUCTS_BACKUP_PRE_M2: 'bozor_products_backup_pre_m2'
};

// Namunaviy dastlabki ma'lumotlar (Seed Data)
const DEFAULT_CATEGORIES = [
    { name: 'PVC Panels', color: '#2563eb' },
    { name: 'Dekorativ Plast 25 sm', color: '#8b5cf6' },
    { name: 'Dekorativ Plast 30 sm', color: '#06b6d4' },
    { name: 'Dekorativ Plast 40 sm', color: '#10b981' },
    { name: 'Qovurg‘ali Dekorativ Plast', color: '#f59e0b' }
];

const SEED_DATA = {
    settings: {
        companyName: "UNVERSAL XARID M",
        companyTagline: "Dekorativ plast va PVC panellari",
        phone: "+998 (91) 346-35-32",
        phoneSecondary: "",
        address: "Toshkent",
        currency: "so'm",
        currencyMode: "both", // 'uzs', 'usd', 'both'
        usdRate: 12850,
        autoUsdSync: true,
        usdRateType: "sell", // 'sell' (Sotilish ⤴️) | 'buy' (Olinish ⤵️)
        usdChannelUrl: "https://t.me/Namangan_Dollar_rasmiy",
        usdBuyRate: null,
        usdSellRate: null,
        usdPostTime: "",
        usdRateUpdatedAt: null,
        receiptFooter: "Xaridingiz uchun tashakkur!",
        taxRate: 0,
        sellerName: "Boshqaruvchi (Kassir)",
        themeMode: "system",
        textScale: 100,
        posBarcodeEnabled: true,
        showCartProfit: false,
        allowNegativeStock: false,
        showCostOnReceipt: false,
        receiptWidth: "80",
        showReceiptQr: false,
        autoPrintReceipt: false
    },

    suppliers: [
        {
            id: "SUP-101",
            name: "Grand Panel Plast MCHJ",
            contactPerson: "Rustam Xoliqov",
            phone: "+998 (90) 911-22-33",
            company: "Grand Panel Plast Zavodi",
            productTypes: "PVX Marmar listlar, PVX shift panellari, L/H Profillar",
            address: "Toshkent vil., Zangiota tumani, Sanoat zonasi 12",
            notes: "Asosiy yetkazib beruvchi, to'lov 50% oldindan, 50% kelgach."
        },
        {
            id: "SUP-102",
            name: "Silk Road Decor MDF",
            contactPerson: "Jasur Qodirov",
            phone: "+998 (93) 555-88-99",
            company: "Silk Road Wood Industries",
            productTypes: "MDF Reykali devor panellari, Akustik kigizli panellar",
            address: "Samarqand sh., Gagarin ko'chasi 88",
            notes: "Sifatli tabiiy eman va yong'oq shponli panellar."
        },
        {
            id: "SUP-103",
            name: "MarmarDecor Tashkent",
            contactPerson: "Bekzod Umarov",
            phone: "+998 (97) 777-10-20",
            company: "MarmarDecor Import",
            productTypes: "UV Glyanets PVX marmar panellari, Akril listlar",
            address: "Toshkent sh., Sergeli tumani, Yangi Sergeli 15",
            notes: "Xitoy va Turkiya importi, to'g'ridan-to'g'ri diler narxlari."
        },
        {
            id: "SUP-104",
            name: "Profil Plast Aksessuar",
            contactPerson: "Mansur Jo'rayev",
            phone: "+998 (99) 812-34-56",
            company: "Profil Plast Master MCHJ",
            productTypes: "Oltin va qora alyumin profillar, H/L birlashtiruvchilar, Montaj yelimi",
            address: "Toshkent sh., Uchtepa tumani, Farhod bozori 4-blok",
            notes: "Oltin, kumush va mat qora burchak profillar yetkazadi."
        }
    ],

    customers: [
        {
            id: "CUST-101",
            name: "Dilshod Qurilish Servis MCHJ",
            phone: "+998 (90) 333-44-55",
            totalSpent: 18450000,
            ordersCount: 5,
            lastPurchase: "2026-08-21T16:20:00",
            notes: "Doimiy korporativ mijoz, ofis va restoranlarni bezatish bilan shug'ullanadi."
        },
        {
            id: "CUST-102",
            name: "Akmal Rahimov (Master)",
            phone: "+998 (91) 234-56-78",
            totalSpent: 9200000,
            ordersCount: 3,
            lastPurchase: "2026-08-20T11:45:00",
            notes: "Mebelchi va ichki interyer ustasi, tez-tez reykali panellar oladi."
        },
        {
            id: "CUST-103",
            name: "EvroStroy Dizayn Studio",
            phone: "+998 (93) 890-12-34",
            totalSpent: 24600000,
            ordersCount: 7,
            lastPurchase: "2026-08-21T14:10:00",
            notes: "Katta kottejlar va kvartiralar dizayn loyihalari bo'yicha doimiy xaridor."
        },
        {
            id: "CUST-104",
            name: "Shohruh Karimov",
            phone: "+998 (97) 456-78-90",
            totalSpent: 3850000,
            ordersCount: 1,
            lastPurchase: "2026-08-19T17:30:00",
            notes: "O'zining uyi zali uchun marmar PVX panel xarid qildi."
        },
        {
            id: "CUST-105",
            name: "Jamshid Aliyev",
            phone: "+998 (94) 678-90-12",
            totalSpent: 5200000,
            ordersCount: 2,
            lastPurchase: "2026-08-18T10:15:00",
            notes: "Hammom va oshxona uchun namga chidamli PVX panellar oldi."
        }
    ],

    products: [
        {
            id: "PNL-101",
            name: "UV Marmar PVX Panel (Calacatta Gold)",
            category: "PVC Panels",
            model: "UV-Marble-01",
            color: "Oq oltin marmar (Yaltiroq)",
            size: "1220 x 2440 x 3 mm",
            unit: "dona",
            buyPrice: 190000,
            sellPrice: 285000,
            stock: 48,
            minStock: 15,
            supplierId: "SUP-103",
            supplierName: "MarmarDecor Tashkent",
            image: "marble-gold",
            description: "3mm qalinlikdagi yuqori sifatli ultrabinafsha (UV) laklangan marmar PVX panel. Suv va olovga chidamli, devor va vanna xonalari uchun ideal."
        },
        {
            id: "PNL-102",
            name: "UV Marmar PVX Panel (Black Marquina)",
            category: "PVC Panels",
            model: "UV-Marble-02",
            color: "Qora oq tomirli marmar (Glyanets)",
            size: "1220 x 2440 x 3 mm",
            unit: "dona",
            buyPrice: 195000,
            sellPrice: 295000,
            stock: 22,
            minStock: 10,
            supplierId: "SUP-103",
            supplierName: "MarmarDecor Tashkent",
            image: "marble-black",
            description: "Luks qora marmar teksturali PVX list. Televizor orqa foni va restoran zallari uchun hashamatli ko'rinish beradi."
        },
        {
            id: "PNL-103",
            name: "UV Marmar PVX Panel (Onyx Royal Emerald)",
            category: "PVC Panels",
            model: "UV-Onyx-05",
            color: "Zumrad yashil oniks",
            size: "1220 x 2440 x 3 mm",
            unit: "dona",
            buyPrice: 210000,
            sellPrice: 320000,
            stock: 6,
            minStock: 10,
            supplierId: "SUP-103",
            supplierName: "MarmarDecor Tashkent",
            image: "marble-green",
            description: "Kam qolgan! Zumrad rangli nodir oniks tosh teksturasi. Premium interyerlar uchun."
        },
        {
            id: "PNL-104",
            name: "MDF Reykali Devor Paneli (Tabiiy Eman)",
            category: "Dekorativ Plast 25 sm",
            model: "MDF-Reyka-290",
            color: "Och Eman (Natural Oak)",
            size: "2900 x 160 x 22 mm",
            unit: "dona",
            buyPrice: 85000,
            sellPrice: 135000,
            stock: 140,
            minStock: 30,
            supplierId: "SUP-102",
            supplierName: "Silk Road Decor MDF",
            image: "wood-oak",
            description: "MDF asosli tabiiy yog'och fakturali reykali panel. Bo'yi 2.9 metr, xonaning polidan shiftigacha bir butun tushadi."
        },
        {
            id: "PNL-105",
            name: "MDF Reykali Devor Paneli (Qora Yong'oq)",
            category: "Dekorativ Plast 25 sm",
            model: "MDF-Reyka-291",
            color: "To'q Yong'oq (Dark Walnut)",
            size: "2900 x 160 x 22 mm",
            unit: "dona",
            buyPrice: 88000,
            sellPrice: 140000,
            stock: 95,
            minStock: 25,
            supplierId: "SUP-102",
            supplierName: "Silk Road Decor MDF",
            image: "wood-walnut",
            description: "Zamonaviy loft va neoklassika uslubidagi to'q yog'och teksturali reykali dekor panel."
        },
        {
            id: "PNL-106",
            name: "Akustik Kigiz Asosli Reykali Panel (SoundProof)",
            category: "Dekorativ Plast 25 sm",
            model: "Acoustic-Panel-Pro",
            color: "Kulrang kigiz + Skandinav emani",
            size: "2400 x 600 x 21 mm",
            unit: "dona",
            buyPrice: 280000,
            sellPrice: 420000,
            stock: 18,
            minStock: 8,
            supplierId: "SUP-102",
            supplierName: "Silk Road Decor MDF",
            image: "acoustic-grey",
            description: "Ovoz yutuvchi qalin kigiz asosga o'rnatilgan shponli reykalar. Shovqinni kamaytiradi, studiya va kinoteatr xonalariga mo'ljallangan."
        },
        {
            id: "PNL-107",
            name: "3D Bambuk Tolali Devor Paneli (To'lqin Wave)",
            category: "Dekorativ Plast 25 sm",
            model: "3D-Bamboo-Wave",
            color: "Bo'yaladigan oq mat",
            size: "500 x 500 x 18 mm",
            unit: "m²",
            buyPrice: 65000,
            sellPrice: 105000,
            stock: 45,
            minStock: 20,
            supplierId: "SUP-102",
            supplierName: "Silk Road Decor MDF",
            image: "bamboo-wave",
            description: "Ekologik toza bambuk tolasidan ishlangan 3D relyefli panel. O'rnatilgach istalgan rangdagi emulsiya bilan bo'yaladi."
        },
        {
            id: "PNL-108",
            name: "Shift uchun PVX Panel (Yaltiroq Oq + Kumush Lenta)",
            category: "PVC Panels",
            model: "PVC-Ceiling-Silver",
            color: "Oq laklangan, kumush chiziqli",
            size: "3000 x 250 x 8 mm",
            unit: "dona",
            buyPrice: 28000,
            sellPrice: 44000,
            stock: 260,
            minStock: 50,
            supplierId: "SUP-101",
            supplierName: "Grand Panel Plast MCHJ",
            image: "pvc-ceiling-white",
            description: "Vanna, oshxona va balkon shiftlari uchun namlikka mutlaqo chidamli PVX panel."
        },
        {
            id: "PNL-109",
            name: "Shift uchun PVX Panel (Oltin chiziqli)",
            category: "PVC Panels",
            model: "PVC-Ceiling-Gold",
            color: "Yaltiroq oq, oltin qirrali",
            size: "3000 x 250 x 8 mm",
            unit: "dona",
            buyPrice: 29000,
            sellPrice: 46000,
            stock: 8,
            minStock: 40,
            supplierId: "SUP-101",
            supplierName: "Grand Panel Plast MCHJ",
            image: "pvc-ceiling-gold",
            description: "Kam qolgan! Oltin chiziqli klassik shift panellari."
        },
        {
            id: "PNL-110",
            name: "PU Tosh Teksturali Devor Paneli (Tog' Qoyasi)",
            category: "Dekorativ Plast 25 sm",
            model: "PU-Stone-Cliff",
            color: "Bazalt tosh kulrang",
            size: "1200 x 600 x 30 mm",
            unit: "dona",
            buyPrice: 150000,
            sellPrice: 235000,
            stock: 32,
            minStock: 12,
            supplierId: "SUP-102",
            supplierName: "Silk Road Decor MDF",
            image: "pu-stone",
            description: "Yengil poliuretan materialdan ishlangan tabiiy tosh relyefi. O'rnatish juda oson, devorga og'irlik bermaydi."
        },
        {
            id: "PNL-111",
            name: "Alyumin Birlashtiruvchi H-Profil (Oltin Yaltiroq)",
            category: "Aksessuarlar va profillar",
            model: "PROF-H-GOLD",
            color: "Yaltiroq Oltin (Anodlangan)",
            size: "2800 x 15 x 3.5 mm",
            unit: "dona",
            buyPrice: 32000,
            sellPrice: 55000,
            stock: 85,
            minStock: 20,
            supplierId: "SUP-104",
            supplierName: "Profil Plast Aksessuar",
            image: "prof-gold",
            description: "PVX marmar listlarni bir-biriga chiroyli va mustahkam ulovchi dekorativ metall profil."
        },
        {
            id: "PNL-112",
            name: "Alyumin Burchak L-Profil (Mat Qora)",
            category: "Aksessuarlar va profillar",
            model: "PROF-L-BLACK",
            color: "Mat Qora",
            size: "2800 x 20 x 20 mm",
            unit: "dona",
            buyPrice: 30000,
            sellPrice: 52000,
            stock: 70,
            minStock: 15,
            supplierId: "SUP-104",
            supplierName: "Profil Plast Aksessuar",
            image: "prof-black",
            description: "Tashqi va ichki burchaklarni professional yopish uchun metall burchaklik."
        },
        {
            id: "PNL-113",
            name: "Maxsus Montaj Yelimi (Panel Fix 310ml Suyuq Mix)",
            category: "Aksessuarlar va profillar",
            model: "GLUE-FIX-310",
            color: "Shaffof / Oq",
            size: "310 ml kartrij",
            unit: "dona",
            buyPrice: 24000,
            sellPrice: 40000,
            stock: 110,
            minStock: 30,
            supplierId: "SUP-104",
            supplierName: "Profil Plast Aksessuar",
            image: "glue-tube",
            description: "PVX marmar listlar va MDF reykali panellarni beton, gipsokarton va g'isht devorga mustahkam yopishtiruvchi kuchli kley."
        }
    ],

    expenses: [
        {
            id: "EXP-101",
            title: "Do'kon va ombor oylik ijarasi",
            category: "Ijara",
            amount: 4500000,
            date: "2026-08-01",
            note: "Avgust oyi uchun savdo paviloni va omborxona ijarasi."
        },
        {
            id: "EXP-102",
            title: "Elektr energiyasi va kommunal to'lovlar",
            category: "Elektr va kommunal",
            amount: 720000,
            date: "2026-08-05",
            note: "Iyul oyi hisoblagich ko'rsatkichlari bo'yicha to'landi."
        },
        {
            id: "EXP-103",
            title: "Omborga yangi partiya keltirish (Dostavka fura)",
            category: "Yetkazib berish va transport",
            amount: 950000,
            date: "2026-08-12",
            note: "Samarqand zavodidan reykali panellarni olib kelish xarajati."
        },
        {
            id: "EXP-104",
            title: "Instagram va Telegram kanallarda targetsion reklama",
            category: "Reklama va marketing",
            amount: 1200000,
            date: "2026-08-15",
            note: "Marmar PVX panellar bo'yicha video reklama kampaniyasi."
        },
        {
            id: "EXP-105",
            title: "Kassir va omborchi avansi",
            category: "Ish haqi",
            amount: 3000000,
            date: "2026-08-15",
            note: "Xodimlar uchun 1-yarim oylik avans to'lovi."
        },
        {
            id: "EXP-106",
            title: "Do'kon stendlari va yoritish chiroqlari ta'miri",
            category: "Xo'jalik va ta'mirlash",
            amount: 340000,
            date: "2026-08-18",
            note: "Yangi vitrina svetodiod chiroqlari sotib olindi."
        }
    ],

    sales: [
        {
            id: "CH-1001",
            receiptSequence: 1,
            receiptNumber: "CH-001",
            legacyReceiptNumber: "CH-1001",
            date: "2026-08-20T10:30:00",
            customerId: "CUST-102",
            customerName: "Akmal Rahimov (Master)",
            customerPhone: "+998 (91) 234-56-78",
            items: [
                {
                    productId: "PNL-104",
                    productName: "MDF Reykali Devor Paneli (Tabiiy Eman)",
                    category: "Dekorativ Plast 25 sm",
                    model: "MDF-Reyka-290",
                    color: "Och Eman (Natural Oak)",
                    size: "2900 x 160 x 22 mm",
                    unit: "dona",
                    buyPrice: 85000,
                    sellPrice: 135000,
                    quantity: 20,
                    total: 2700000
                },
                {
                    productId: "PNL-113",
                    productName: "Maxsus Montaj Yelimi (Panel Fix 310ml Suyuq Mix)",
                    category: "Aksessuarlar va profillar",
                    model: "GLUE-FIX-310",
                    color: "Shaffof / Oq",
                    size: "310 ml kartrij",
                    unit: "dona",
                    buyPrice: 24000,
                    sellPrice: 40000,
                    quantity: 4,
                    total: 160000
                }
            ],
            subtotal: 2860000,
            discount: 60000,
            totalAmount: 2800000,
            totalCost: 1796000,
            profit: 1004000,
            paymentMethod: "card",
            seller: "Kassir (Rustam)",
            notes: "Kottej zali uchun reykali panellar."
        },
        {
            id: "CH-1002",
            receiptSequence: 2,
            receiptNumber: "CH-002",
            legacyReceiptNumber: "CH-1002",
            date: "2026-08-21T11:15:00",
            customerId: "CUST-103",
            customerName: "EvroStroy Dizayn Studio",
            customerPhone: "+998 (93) 890-12-34",
            items: [
                {
                    productId: "PNL-101",
                    productName: "UV Marmar PVX Panel (Calacatta Gold)",
                    category: "PVC Panels",
                    model: "UV-Marble-01",
                    color: "Oq oltin marmar (Yaltiroq)",
                    size: "1220 x 2440 x 3 mm",
                    unit: "dona",
                    buyPrice: 190000,
                    sellPrice: 285000,
                    quantity: 12,
                    total: 3420000
                },
                {
                    productId: "PNL-111",
                    productName: "Alyumin Birlashtiruvchi H-Profil (Oltin Yaltiroq)",
                    category: "Aksessuarlar va profillar",
                    model: "PROF-H-GOLD",
                    color: "Yaltiroq Oltin (Anodlangan)",
                    size: "2800 x 15 x 3.5 mm",
                    unit: "dona",
                    buyPrice: 32000,
                    sellPrice: 55000,
                    quantity: 10,
                    total: 550000
                },
                {
                    productId: "PNL-113",
                    productName: "Maxsus Montaj Yelimi (Panel Fix 310ml Suyuq Mix)",
                    category: "Aksessuarlar va profillar",
                    model: "GLUE-FIX-310",
                    color: "Shaffof / Oq",
                    size: "310 ml kartrij",
                    unit: "dona",
                    buyPrice: 24000,
                    sellPrice: 40000,
                    quantity: 6,
                    total: 240000
                }
            ],
            subtotal: 4210000,
            discount: 110000,
            totalAmount: 4100000,
            totalCost: 2744000,
            profit: 1356000,
            paymentMethod: "transfer",
            seller: "Kassir (Rustam)",
            notes: "Restoran devori dekoratsiyasi uchun."
        },
        {
            id: "CH-1003",
            receiptSequence: 3,
            receiptNumber: "CH-003",
            legacyReceiptNumber: "CH-1003",
            date: "2026-08-21T15:40:00",
            customerId: "CUST-101",
            customerName: "Dilshod Qurilish Servis MCHJ",
            customerPhone: "+998 (90) 333-44-55",
            items: [
                {
                    productId: "PNL-102",
                    productName: "UV Marmar PVX Panel (Black Marquina)",
                    category: "PVC Panels",
                    model: "UV-Marble-02",
                    color: "Qora oq tomirli marmar (Glyanets)",
                    size: "1220 x 2440 x 3 mm",
                    unit: "dona",
                    buyPrice: 195000,
                    sellPrice: 295000,
                    quantity: 8,
                    total: 2360000
                },
                {
                    productId: "PNL-106",
                    productName: "Akustik Kigiz Asosli Reykali Panel (SoundProof)",
                    category: "Dekorativ Plast 25 sm",
                    model: "Acoustic-Panel-Pro",
                    color: "Kulrang kigiz + Skandinav emani",
                    size: "2400 x 600 x 21 mm",
                    unit: "dona",
                    buyPrice: 280000,
                    sellPrice: 420000,
                    quantity: 6,
                    total: 2520000
                }
            ],
            subtotal: 4880000,
            discount: 180000,
            totalAmount: 4700000,
            totalCost: 3240000,
            profit: 1460000,
            paymentMethod: "cash",
            seller: "Kassir (Rustam)",
            notes: "Ofis majlislar zali va koridor uchun."
        },
        {
            id: "CH-1004",
            receiptSequence: 4,
            receiptNumber: "CH-004",
            legacyReceiptNumber: "CH-1004",
            date: "2026-08-22T09:10:00",
            customerId: "CUST-104",
            customerName: "Shohruh Karimov",
            customerPhone: "+998 (97) 456-78-90",
            items: [
                {
                    productId: "PNL-101",
                    productName: "UV Marmar PVX Panel (Calacatta Gold)",
                    category: "PVC Panels",
                    model: "UV-Marble-01",
                    color: "Oq oltin marmar (Yaltiroq)",
                    size: "1220 x 2440 x 3 mm",
                    unit: "dona",
                    buyPrice: 190000,
                    sellPrice: 285000,
                    quantity: 4,
                    total: 1140000
                },
                {
                    productId: "PNL-112",
                    productName: "Alyumin Burchak L-Profil (Mat Qora)",
                    category: "Aksessuarlar va profillar",
                    model: "PROF-L-BLACK",
                    color: "Mat Qora",
                    size: "2800 x 20 x 20 mm",
                    unit: "dona",
                    buyPrice: 30000,
                    sellPrice: 52000,
                    quantity: 4,
                    total: 208000
                },
                {
                    productId: "PNL-113",
                    productName: "Maxsus Montaj Yelimi (Panel Fix 310ml Suyuq Mix)",
                    category: "Aksessuarlar va profillar",
                    model: "GLUE-FIX-310",
                    color: "Shaffof / Oq",
                    size: "310 ml kartrij",
                    unit: "dona",
                    buyPrice: 24000,
                    sellPrice: 40000,
                    quantity: 2,
                    total: 80000
                }
            ],
            subtotal: 1428000,
            discount: 28000,
            totalAmount: 1400000,
            totalCost: 928000,
            profit: 472000,
            paymentMethod: "cash",
            seller: "Kassir (Rustam)",
            notes: "Xususiy xonadon TV zona foni uchun."
        }
    ]
};

// Store Klasi
class StoreManager {
    constructor() {
        this._saleLock = false;
        this.init();
    }

    init() {
        // 1. Agar localStorage bo'sh bo'lsa va AndroidBridge mavjud bo'lsa, zaxiradan tiklaymiz
        if (!localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
            if (window.AndroidBridge && window.AndroidBridge.getData) {
                try {
                    const initFlag = window.AndroidBridge.getData(STORAGE_KEYS.INITIALIZED);
                    if (initFlag === 'true') {
                        [
                            STORAGE_KEYS.PRODUCTS,
                            STORAGE_KEYS.SALES,
                            STORAGE_KEYS.CUSTOMERS,
                            STORAGE_KEYS.SUPPLIERS,
                            STORAGE_KEYS.EXPENSES,
                            STORAGE_KEYS.SETTINGS,
                            STORAGE_KEYS.DEBTS,
                            STORAGE_KEYS.DEBT_PAYMENTS,
                            STORAGE_KEYS.RETURNS,
                            STORAGE_KEYS.RECEIPT_COUNTER
                        ].forEach(key => {
                            const val = window.AndroidBridge.getData(key);
                            if (val) localStorage.setItem(key, val);
                        });
                        localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
                    }
                } catch (e) {
                    console.warn("AndroidBridge tiklashda ogohlantirish:", e);
                }
            }
        }

        // 2. Dastlabki ma'lumotlar bilan initsializatsiya
        if (!localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
            this.resetToSeedData();
        }

        // 3. Mavjud eski savdolarni yagona ketma-ketlikka o'tkazish (Avtomatik migratsiya)
        this.migrateExistingSales();

        // 4. Ikki valyuta, qarzlar va vozvratlarni xavfsiz migratsiya qilish (mavjud ma'lumotni buzmasdan)
        this.migrateV2();

        // 5. Eski mahsulotlarni zaxiralab, dona + m² o'lchamlariga xavfsiz o'tkazish
        this.migrateProductsM2();
    }

    // Standart ma'lumotlarni qayta tiklash
    resetToSeedData() {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(SEED_DATA.products));
        localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(SEED_DATA.sales));
        localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(SEED_DATA.customers));
        localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(SEED_DATA.suppliers));
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(SEED_DATA.expenses));
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(SEED_DATA.settings));
        localStorage.setItem(STORAGE_KEYS.DEBTS, JSON.stringify([]));
        localStorage.setItem(STORAGE_KEYS.DEBT_PAYMENTS, JSON.stringify([]));
        localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify([]));
        localStorage.setItem(STORAGE_KEYS.RECEIPT_COUNTER, String(SEED_DATA.sales.length));
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');

        // Android Native Bridge ga ham zaxiralash
        [
            STORAGE_KEYS.PRODUCTS,
            STORAGE_KEYS.SALES,
            STORAGE_KEYS.CUSTOMERS,
            STORAGE_KEYS.SUPPLIERS,
            STORAGE_KEYS.EXPENSES,
            STORAGE_KEYS.SETTINGS,
            STORAGE_KEYS.DEBTS,
            STORAGE_KEYS.DEBT_PAYMENTS,
            STORAGE_KEYS.RETURNS
        ].forEach(k => {
            this._persistToAndroidBridge(k, localStorage.getItem(k));
        });
        this._persistToAndroidBridge(STORAGE_KEYS.RECEIPT_COUNTER, String(SEED_DATA.sales.length));
        this._persistToAndroidBridge(STORAGE_KEYS.INITIALIZED, 'true');
    }

    // Helper metodlar
    _get(key) {
        try {
            let data = localStorage.getItem(key);
            if (!data && window.AndroidBridge && window.AndroidBridge.getData) {
                const bData = window.AndroidBridge.getData(key);
                if (bData) {
                    data = bData;
                    localStorage.setItem(key, data);
                }
            }
            if (!data || data === 'null' || data === 'undefined') {
                return [];
            }
            const parsed = JSON.parse(data);
            return parsed !== null && parsed !== undefined ? parsed : [];
        } catch (e) {
            console.error(`Error reading ${key} from localStorage:`, e);
            return [];
        }
    }

    _set(key, data) {
        try {
            const jsonStr = JSON.stringify(data);
            localStorage.setItem(key, jsonStr);
            this._persistToAndroidBridge(key, jsonStr);
            return true;
        } catch (e) {
            console.error(`Error saving ${key} to localStorage:`, e);
            return false;
        }
    }

    _getRaw(key) {
        try {
            let val = localStorage.getItem(key);
            if ((val === null || val === undefined) && window.AndroidBridge && window.AndroidBridge.getData) {
                val = window.AndroidBridge.getData(key);
                if (val !== null && val !== undefined) {
                    localStorage.setItem(key, String(val));
                }
            }
            return val;
        } catch (e) {
            return null;
        }
    }

    _setRaw(key, val) {
        try {
            const strVal = String(val);
            localStorage.setItem(key, strVal);
            this._persistToAndroidBridge(key, strVal);
            return true;
        } catch (e) {
            return false;
        }
    }

    _persistToAndroidBridge(key, stringValue) {
        try {
            if (window.AndroidBridge && window.AndroidBridge.saveData) {
                window.AndroidBridge.saveData(key, stringValue);
            }
        } catch (e) {
            console.warn("AndroidBridge saveData failed:", e);
        }
    }

    _formatReceiptNumber(sequence) {
        if (typeof Utils !== 'undefined' && typeof Utils.formatReceiptNumber === 'function') {
            return Utils.formatReceiptNumber(sequence);
        }
        if (!sequence && sequence !== 0) return 'CH-001';
        const num = Math.max(1, parseInt(sequence, 10) || 1);
        return num < 1000 ? `CH-${String(num).padStart(3, '0')}` : `CH-${num}`;
    }

    _generateId(prefix = 'ID') {
        if (typeof Utils !== 'undefined' && typeof Utils.generateId === 'function') {
            return Utils.generateId(prefix);
        }
        const random = Math.floor(1000 + Math.random() * 9000);
        const timestamp = Date.now().toString().slice(-4);
        return `${prefix}-${timestamp}${random}`;
    }

    _getTodayDate() {
        if (typeof Utils !== 'undefined' && typeof Utils.getTodayDate === 'function') {
            return Utils.getTodayDate();
        }
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // ==========================================
    // CHEK KETMA-KETLIGI VA MIGRATSIYA
    // ==========================================
    getReceiptCounter() {
        if (window.AndroidBridge && typeof window.AndroidBridge.getReceiptCounter === 'function') {
            try {
                const nativeCount = window.AndroidBridge.getReceiptCounter();
                if (nativeCount !== null && nativeCount !== undefined && !isNaN(nativeCount) && Number(nativeCount) > 0) {
                    return Number(nativeCount);
                }
            } catch (e) {}
        }
        let counter = parseInt(this._getRaw(STORAGE_KEYS.RECEIPT_COUNTER), 10);
        if (isNaN(counter) || counter < 0) {
            const sales = this.getSales();
            counter = sales.reduce((max, s) => Math.max(max, Number(s.receiptSequence) || 0), 0);
            this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(counter));
        }
        return counter;
    }

    async getNextReceiptSequence() {
        if (window.AndroidBridge && typeof window.AndroidBridge.getNextReceiptSequence === 'function') {
            try {
                const nativeSeq = window.AndroidBridge.getNextReceiptSequence();
                if (nativeSeq !== null && nativeSeq !== undefined && !isNaN(nativeSeq) && Number(nativeSeq) > 0) {
                    this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(nativeSeq));
                    return Number(nativeSeq);
                }
            } catch (e) {
                console.warn("AndroidBridge getNextReceiptSequence failed, falling back to local counter:", e);
            }
        }
        let counter = this.getReceiptCounter();
        counter += 1;
        this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(counter));
        if (window.AndroidBridge && typeof window.AndroidBridge.setReceiptCounter === 'function') {
            try { window.AndroidBridge.setReceiptCounter(counter); } catch (e) {}
        }
        return counter;
    }

    // Mavjud savdolarni asl sanasi bo'yicha ketma-ket qayta tartiblash va migratsiya qilish
    migrateExistingSales() {
        try {
            let sales = this.getSales();
            if (!Array.isArray(sales) || sales.length === 0) {
                return { total: 0, migrated: 0, lastNumber: 'CH-000', nextNumber: 'CH-001' };
            }

            // Asl yaratilgan sanasi bo'yicha eng eskisidan eng yangisigacha tartiblaymiz (stabil tie-breaker: id)
            const sortedAscending = [...sales].sort((a, b) => {
                const timeA = new Date(a.date || a.createdAt || 0).getTime();
                const timeB = new Date(b.date || b.createdAt || 0).getTime();
                if (timeA !== timeB) return timeA - timeB;
                return String(a.id || '').localeCompare(String(b.id || ''));
            });

            let migratedCount = 0;
            let maxSeq = 0;

            sortedAscending.forEach((sale, index) => {
                const seq = index + 1;
                maxSeq = seq;
                if (!sale.receiptSequence || sale.receiptSequence !== seq || !sale.receiptNumber) {
                    migratedCount++;
                    if (!sale.legacyReceiptNumber) {
                        sale.legacyReceiptNumber = sale.receiptNumber || sale.id;
                    }
                    sale.receiptSequence = seq;
                    sale.receiptNumber = this._formatReceiptNumber(seq);
                }
            });

            // Doimiy counter ni yangilaymiz (hech qachon maxSeq dan kam bo'lmasin)
            let currentCounter = parseInt(this._getRaw(STORAGE_KEYS.RECEIPT_COUNTER), 10);
            const targetCounter = Math.max(isNaN(currentCounter) ? 0 : currentCounter, maxSeq);
            this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(targetCounter));
            if (window.AndroidBridge && typeof window.AndroidBridge.setReceiptCounter === 'function') {
                try { window.AndroidBridge.setReceiptCounter(targetCounter); } catch (e) {}
            }

            // UI uchun eng yangi savdo birinchi ko'rinishi uchun teskari tartibda saqlaymiz
            const displaySorted = sortedAscending.sort((a, b) => {
                const timeA = new Date(a.date || a.createdAt || 0).getTime();
                const timeB = new Date(b.date || b.createdAt || 0).getTime();
                if (timeA !== timeB) return timeB - timeA;
                return (b.receiptSequence || 0) - (a.receiptSequence || 0);
            });

            this._set(STORAGE_KEYS.SALES, displaySorted);
            this._setRaw(STORAGE_KEYS.MIGRATION_VERSION, '1');

            const lastSeq = this.getReceiptCounter();
            const lastNumber = this._formatReceiptNumber(lastSeq);
            const nextNumber = this._formatReceiptNumber(lastSeq + 1);

            const report = {
                total: sortedAscending.length,
                migrated: migratedCount,
                lastSequence: lastSeq,
                lastNumber: lastNumber,
                nextNumber: nextNumber,
                timestamp: new Date().toISOString()
            };

            window._salesMigrationReport = report;
            return report;
        } catch (e) {
            console.error("Savdolarni migratsiya qilishda xatolik:", e);
            return null;
        }
    }

    // ==========================================
    // SOZLAMALAR VA VALYUTA KURSI (SETTINGS)
    // ==========================================
    getSettings() {
        try {
            const settings = this._get(STORAGE_KEYS.SETTINGS);
            if (settings && typeof settings === 'object' && !Array.isArray(settings) && Object.keys(settings).length > 0) {
                return { ...SEED_DATA.settings, ...settings };
            }
        } catch (e) {
            console.error("Error reading settings:", e);
        }
        return { ...SEED_DATA.settings };
    }

    getUsdRate() {
        const s = this.getSettings();
        const r = Number(s.usdRate);
        return Number.isFinite(r) && r > 0 ? r : 12850;
    }

    updateSettings(newSettings) {
        const current = this.getSettings();
        const updated = { ...current, ...newSettings };
        updated.usdRate = Math.max(1, Number(updated.usdRate) || 12850);
        if (!['uzs', 'usd', 'both'].includes(updated.currencyMode)) {
            updated.currencyMode = 'both';
        }
        this._set(STORAGE_KEYS.SETTINGS, updated);

        const rateChanged = Number(updated.usdRate) !== Number(current.usdRate);
        const metaChanged = Number(updated.usdBuyRate) !== Number(current.usdBuyRate) ||
            Number(updated.usdSellRate) !== Number(current.usdSellRate) ||
            (updated.usdPostTime || '') !== (current.usdPostTime || '');

        // Dollar kursi o'zgarganda USD narxli mahsulotlarning so'm ekvivalentini yangilash
        const rate = updated.usdRate;
        const products = this.getProducts();
        let touched = false;
        const syncedProducts = products.map(p => {
            if (p.priceCurrency === 'USD') {
                const buyUsd = Number(p.buyPriceUsd ?? p.buyPriceOrig ?? 0) || 0;
                const sellUsd = Number(p.sellPriceUsd ?? p.sellPriceOrig ?? 0) || 0;
                const newBuy = Math.round(buyUsd * rate);
                const newSell = Math.round(sellUsd * rate);
                if (rateChanged || p.buyPrice !== newBuy || p.sellPrice !== newSell || p.price !== newSell) {
                    touched = true;
                    return {
                        ...p,
                        buyPrice: newBuy,
                        sellPrice: newSell,
                        price: newSell
                    };
                }
            }
            return p;
        });
        if (touched) {
            this._set(STORAGE_KEYS.PRODUCTS, syncedProducts);
        }

        if ((rateChanged || metaChanged || touched) && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try {
                window.dispatchEvent(new CustomEvent('bazzar:rate-updated', {
                    detail: { usdRate: updated.usdRate, settings: updated }
                }));
            } catch (e) {}
        }
        return updated;
    }

    _decodeHtmlEntities(str) {
        return String(str || '')
            .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
            .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
            .replace(/&nbsp;/g, ' ');
    }

    _cleanRateNumber(raw) {
        if (!raw) return 0;
        const digits = String(raw).replace(/[^0-9]/g, '');
        const num = parseInt(digits, 10);
        return Number.isFinite(num) ? num : 0;
    }

    _parseTelegramCurrencyPost(rawInput, postDateIso = '') {
        let text = this._decodeHtmlEntities(
            String(rawInput || '')
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<[^>]+>/g, '')
        );
        text = text
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/[*_~`]/g, '');

        const isCurrencyPost = /#валютакурси/i.test(text) ||
            /АҚШ\s*Доллари/i.test(text) ||
            (/Олиниши/i.test(text) && /Сотилиши/i.test(text));
        if (!isCurrencyPost) return null;

        const usdIdx = text.search(/АҚШ\s*Доллари/i);
        const usdSection = usdIdx >= 0 ? text.slice(usdIdx) : text;

        let buyRate = 0;
        let sellRate = 0;

        const buyEmojiMatch = usdSection.match(/⤵️[^\n\d]{0,25}(\d{2}[\s'’.,]?\d{3})/);
        const sellEmojiMatch = usdSection.match(/⤴️[^\n\d]{0,25}(\d{2}[\s'’.,]?\d{3})/);

        if (buyEmojiMatch) buyRate = this._cleanRateNumber(buyEmojiMatch[1]);
        if (sellEmojiMatch) sellRate = this._cleanRateNumber(sellEmojiMatch[1]);

        if (!buyRate) {
            const m = usdSection.match(/Олиниши[^\n]*?100\s*\$\s*=\s*([\d\s'’.,]+)/i);
            if (m) {
                const per100 = this._cleanRateNumber(m[1]);
                if (per100 >= 500000) buyRate = Math.round(per100 / 100);
            }
        }
        if (!sellRate) {
            const m = usdSection.match(/Сотилиши[^\n]*?100\s*\$\s*=\s*([\d\s'’.,]+)/i);
            if (m) {
                const per100 = this._cleanRateNumber(m[1]);
                if (per100 >= 500000) sellRate = Math.round(per100 / 100);
            }
        }

        if (buyRate < 5000 || buyRate > 50000) buyRate = 0;
        if (sellRate < 5000 || sellRate > 50000) sellRate = 0;

        if (!buyRate && !sellRate) return null;
        if (!sellRate) sellRate = buyRate;
        if (!buyRate) buyRate = sellRate;

        const timeMatch = text.match(/(\d{1,2}:\d{2}\s*,\s*\d{2}\/\d{2}\/\d{4})/);
        return {
            buyRate,
            sellRate,
            postTime: timeMatch ? timeMatch[1] : '',
            postDateIso: postDateIso || ''
        };
    }

    _extractRateFromTelegramText(payload) {
        const raw = String(payload || '');
        if (!raw) return null;

        if (raw.includes('class="tgme_widget_message_wrap')) {
            const blocks = raw.split(/class="tgme_widget_message_wrap/i);
            for (let i = blocks.length - 1; i >= 1; i--) {
                const block = blocks[i];
                const textMatch = block.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
                if (!textMatch) continue;
                const dateMatch = block.match(/<time[^>]*datetime="([^"]+)"/i);
                const parsed = this._parseTelegramCurrencyPost(textMatch[1], dateMatch ? dateMatch[1] : '');
                if (parsed) return parsed;
            }
            return null;
        }

        let chunks = raw.split(/(?=\[#валютакурси|#валютакурси)/i);
        if (chunks.length <= 1) {
            chunks = raw.split(/(?=АҚШ\s*Доллари)/i);
        }
        for (let i = chunks.length - 1; i >= 0; i--) {
            const parsed = this._parseTelegramCurrencyPost(chunks[i].slice(0, 1800), '');
            if (parsed) return parsed;
        }
        return null;
    }

    async _fetchWithTimeout(url, timeoutMs = 5000) {
        const hasAbort = typeof AbortController !== 'undefined';
        const ac = hasAbort ? new AbortController() : null;
        const timer = hasAbort ? setTimeout(() => { try { ac.abort(); } catch (e) {} }, timeoutMs) : null;
        try {
            const opts = { cache: 'no-store' };
            if (ac) opts.signal = ac.signal;
            return await fetch(url, opts);
        } finally {
            if (timer) clearTimeout(timer);
        }
    }

    async syncUsdRateFromChannel({ force = false, silent = true } = {}) {
        if (this._usdSyncInFlight && !force) {
            return this._usdSyncInFlight;
        }

        const run = async () => {
            try {
                const settings = this.getSettings();
                if (!force && settings.autoUsdSync === false) {
                    return null;
                }
                if (typeof fetch !== 'function') return null;

                const encodedTgUrl = encodeURIComponent('https://t.me/s/Namangan_Dollar_rasmiy');
                const ts = Date.now();
                const sources = [];

                if (typeof window === 'undefined' || window.location.protocol !== 'file:') {
                    sources.push({ kind: 'json-api', url: `/api/usd-rate?_=${ts}`, timeout: 2500 });
                }
                // Jina Reader — no query string, no custom headers (avoids CORS preflight)
                sources.push({ kind: 'raw-text', url: 'https://r.jina.ai/https://t.me/s/Namangan_Dollar_rasmiy', timeout: 6500 });
                sources.push({ kind: 'json-api', url: `https://bazzar-uz.vercel.app/api/usd-rate?_=${ts}`, timeout: 3500 });
                sources.push({ kind: 'json-api', url: `https://bazzar-admin-pwa.vercel.app/api/usd-rate?_=${ts}`, timeout: 3500 });
                sources.push({ kind: 'raw-text', url: `https://api.allorigins.win/raw?url=${encodedTgUrl}&_=${ts}`, timeout: 7500 });
                sources.push({ kind: 'allorigins-get', url: `https://api.allorigins.win/get?url=${encodedTgUrl}&_=${ts}`, timeout: 7500 });

                let data = null;
                for (const src of sources) {
                    try {
                        const resp = await this._fetchWithTimeout(src.url, src.timeout);
                        if (!resp || !resp.ok) continue;

                        if (src.kind === 'json-api') {
                            const json = await resp.json();
                            if (json && json.ok && (json.sellRate || json.buyRate)) {
                                data = {
                                    buyRate: Number(json.buyRate) || Number(json.sellRate),
                                    sellRate: Number(json.sellRate) || Number(json.buyRate),
                                    postTime: json.postTime || ''
                                };
                                break;
                            }
                        } else if (src.kind === 'raw-text') {
                            const text = await resp.text();
                            const parsed = this._extractRateFromTelegramText(text);
                            if (parsed && (parsed.sellRate || parsed.buyRate)) {
                                data = parsed;
                                break;
                            }
                        } else if (src.kind === 'allorigins-get') {
                            const json = await resp.json();
                            const parsed = this._extractRateFromTelegramText(json && json.contents);
                            if (parsed && (parsed.sellRate || parsed.buyRate)) {
                                data = parsed;
                                break;
                            }
                        }
                    } catch (e) {}
                }

                if (!data) {
                    return null;
                }

                const rateType = (settings.usdRateType || 'sell') === 'buy' ? 'buy' : 'sell';
                const chosenRate = rateType === 'buy'
                    ? (Number(data.buyRate) || Number(data.sellRate))
                    : (Number(data.sellRate) || Number(data.buyRate));

                if (!chosenRate || chosenRate < 5000) return null;

                const prevRate = Number(settings.usdRate) || 0;
                const changed = prevRate !== chosenRate;
                const metaChanged = Number(settings.usdBuyRate) !== Number(data.buyRate) ||
                    Number(settings.usdSellRate) !== Number(data.sellRate) ||
                    (settings.usdPostTime || '') !== (data.postTime || '');

                this.updateSettings({
                    usdRate: chosenRate,
                    usdBuyRate: Number(data.buyRate) || chosenRate,
                    usdSellRate: Number(data.sellRate) || chosenRate,
                    usdPostTime: data.postTime || '',
                    usdRateUpdatedAt: new Date().toISOString()
                });

                // Ochiq bo'limlarni avtomatik yangilash
                if (typeof window !== 'undefined') {
                    const view = window.App ? window.App.currentView : '';
                    if (view === 'settings' && window.SettingsModule) {
                        if (typeof SettingsModule.refreshUsdDomFromStore === 'function') {
                            SettingsModule.refreshUsdDomFromStore();
                        } else if (changed || metaChanged) {
                            SettingsModule.render();
                        }
                    } else if (changed) {
                        if (view === 'products' && window.ProductsModule) ProductsModule.render();
                        else if (view === 'pos' && window.POSModule) POSModule.render();
                        else if (view === 'sales' && window.SalesModule) SalesModule.render();
                        else if (view === 'debts' && window.DebtsModule) DebtsModule.render();
                        else if (view === 'returns' && window.ReturnsModule) ReturnsModule.render();
                        else if (view === 'expenses' && window.ExpensesModule) ExpensesModule.render();
                        else if (view === 'reports' && window.ReportsModule) ReportsModule.render();
                        else if (view === 'customers' && window.CustomersModule) CustomersModule.render();
                    }

                    if (changed && typeof Utils !== 'undefined') {
                        Utils.showToast(`Dollar kursi yangilandi: 1 $ = ${Utils.formatMoney(chosenRate)}`, "info");
                    } else if (!silent && typeof Utils !== 'undefined') {
                        Utils.showToast(`Kurs yangilandi: 1 $ = ${Utils.formatMoney(chosenRate)}`, "success");
                    }
                }

                return {
                    changed,
                    rate: chosenRate,
                    buyRate: data.buyRate,
                    sellRate: data.sellRate,
                    postTime: data.postTime
                };
            } catch (err) {
                console.warn("syncUsdRateFromChannel error:", err);
                return null;
            }
        };

        const promise = run().finally(() => {
            if (this._usdSyncInFlight === promise) {
                this._usdSyncInFlight = null;
            }
        });
        this._usdSyncInFlight = promise;
        return promise;
    }

    // ==========================================
    // MAHSULOTLAR (PRODUCTS & INVENTORY)
    // ==========================================
    getProductPrices(product, customRate = null) {
        const rate = Number(customRate) > 0 ? Number(customRate) : this.getUsdRate();
        if (!product) {
            return { currency: 'UZS', buyUzs: 0, buyUsd: 0, sellUzs: 0, sellUsd: 0, profitUzs: 0, profitUsd: 0 };
        }
        const cur = (product.priceCurrency || 'UZS').toUpperCase();
        let buyUzs, buyUsd, sellUzs, sellUsd;
        if (cur === 'USD') {
            buyUsd = Number(product.buyPriceUsd ?? 0) || Math.round(((Number(product.buyPrice) || 0) / rate) * 100) / 100;
            sellUsd = Number(product.sellPriceUsd ?? 0) || Math.round(((Number(product.sellPrice) || 0) / rate) * 100) / 100;
            buyUzs = Math.round(buyUsd * rate);
            sellUzs = Math.round(sellUsd * rate);
        } else {
            buyUzs = Number(product.buyPrice) || 0;
            sellUzs = Number(product.sellPrice) || 0;
            buyUsd = Math.round((buyUzs / rate) * 100) / 100;
            sellUsd = Math.round((sellUzs / rate) * 100) / 100;
        }
        return {
            currency: cur,
            buyUzs,
            buyUsd,
            sellUzs,
            sellUsd,
            profitUzs: sellUzs - buyUzs,
            profitUsd: Math.round((sellUsd - buyUsd) * 100) / 100
        };
    }

    getProducts() {
        let products = this._get(STORAGE_KEYS.PRODUCTS) || [];
        let migrated = false;
        products = products.map(p => {
            if (p.category === 'Dekorativ panellar' || p.category === 'decorative') {
                p.category = 'Dekorativ Plast 25 sm';
                migrated = true;
            } else if (p.category === 'PVX panellar' || p.category === 'pvc' || p.category === 'Aksessuarlar va profillar') {
                p.category = 'PVC Panels';
                migrated = true;
            }
            return p;
        });
        if (migrated) {
            this._set(STORAGE_KEYS.PRODUCTS, products);
        }
        return products;
    }

    getProductById(id) {
        return this.getProducts().find(p => p.id === id) || null;
    }

    _normalizeProductPrices(productData, fallbackProduct = null) {
        const rate = this.getUsdRate();
        const cur = (productData.priceCurrency || fallbackProduct?.priceCurrency || 'UZS').toUpperCase();
        if (cur === 'USD') {
            const buyUsd = productData.buyPriceUsd !== undefined
                ? Number(productData.buyPriceUsd) || 0
                : (productData.buyPrice !== undefined ? Number(productData.buyPrice) || 0 : Number(fallbackProduct?.buyPriceUsd || 0));
            const sellUsd = productData.sellPriceUsd !== undefined
                ? Number(productData.sellPriceUsd) || 0
                : (productData.sellPrice !== undefined ? Number(productData.sellPrice) || 0 : Number(fallbackProduct?.sellPriceUsd || 0));
            return {
                priceCurrency: 'USD',
                buyPriceUsd: buyUsd,
                sellPriceUsd: sellUsd,
                buyPrice: Math.round(buyUsd * rate),
                sellPrice: Math.round(sellUsd * rate),
                price: Math.round(sellUsd * rate)
            };
        }
        const buyUzs = productData.buyPrice !== undefined ? Number(productData.buyPrice) || 0 : (fallbackProduct?.buyPrice || 0);
        const sellUzs = productData.sellPrice !== undefined ? Number(productData.sellPrice) || 0 : (fallbackProduct?.sellPrice || 0);
        return {
            priceCurrency: 'UZS',
            buyPriceUsd: Math.round((buyUzs / rate) * 100) / 100,
            sellPriceUsd: Math.round((sellUzs / rate) * 100) / 100,
            buyPrice: Math.round(buyUzs),
            sellPrice: Math.round(sellUzs),
            price: Math.round(sellUzs)
        };
    }

    addProduct(productData) {
        const products = this.getProducts();
        const normPrices = this._normalizeProductPrices(productData);
        const lengthM = typeof Utils !== 'undefined' ? Utils.parseDecimal(productData.lengthM) : (Number(productData.lengthM) || 0);
        const widthCm = typeof Utils !== 'undefined' ? Utils.parseDecimal(productData.widthCm) : (Number(productData.widthCm) || 0);
        const thicknessCm = typeof Utils !== 'undefined' ? Utils.parseDecimal(productData.thicknessCm) : (Number(productData.thicknessCm) || 0);
        const pieceM2 = (lengthM > 0 && widthCm > 0)
            ? (typeof Utils !== 'undefined' ? Utils.calcPieceM2(lengthM, widthCm) : Math.round(((lengthM * widthCm) / 100) * 1e6) / 1e6)
            : (Number(productData.pieceM2) || 0);
        const formattedSize = (lengthM > 0 && widthCm > 0 && typeof Utils !== 'undefined')
            ? Utils.formatDimensionsLabel(lengthM, widthCm, thicknessCm)
            : (productData.size || '');
        const priceUnit = (productData.priceUnit || productData.unit) === 'm²' ? 'm²' : 'dona';
        const newProduct = {
            id: productData.id || this._generateId('PNL'),
            name: productData.name || '',
            category: productData.category || 'Dekorativ Plast 25 sm',
            model: productData.model || '',
            barcode: productData.barcode || '',
            color: productData.color || '',
            lengthM: lengthM > 0 ? lengthM : null,
            widthCm: widthCm > 0 ? widthCm : null,
            thicknessCm: thicknessCm > 0 ? thicknessCm : null,
            pieceM2,
            size: formattedSize,
            dimensions: formattedSize,
            unit: priceUnit,
            priceUnit,
            ...normPrices,
            stock: Math.max(0, Math.round(Number(productData.stock) || 0)),
            minStock: Math.max(0, Math.round(Number(productData.minStock) || 5)),
            isPublished: productData.isPublished !== undefined ? productData.isPublished : true,
            isArchived: !!productData.isArchived,
            isFeatured: !!productData.isFeatured,
            badge: productData.badge || '',
            supplierId: productData.supplierId || '',
            supplierName: productData.supplierName || '',
            image: productData.image || 'default-panel',
            description: productData.description || '',
            createdAt: new Date().toISOString()
        };
        products.unshift(newProduct);
        this._set(STORAGE_KEYS.PRODUCTS, products);
        return newProduct;
    }

    updateProduct(id, updates) {
        const products = this.getProducts();
        const index = products.findIndex(p => p.id === id);
        if (index === -1) return null;

        const existing = products[index];
        const hasPriceUpdate = updates.priceCurrency !== undefined || updates.buyPrice !== undefined ||
            updates.sellPrice !== undefined || updates.buyPriceUsd !== undefined || updates.sellPriceUsd !== undefined;
        const normPrices = hasPriceUpdate ? this._normalizeProductPrices(updates, existing) : {};

        const hasDimUpdate = updates.lengthM !== undefined || updates.widthCm !== undefined || updates.thicknessCm !== undefined;
        let dimPatch = {};
        if (hasDimUpdate) {
            const lengthM = typeof Utils !== 'undefined' ? Utils.parseDecimal(updates.lengthM !== undefined ? updates.lengthM : existing.lengthM) : (Number(updates.lengthM ?? existing.lengthM) || 0);
            const widthCm = typeof Utils !== 'undefined' ? Utils.parseDecimal(updates.widthCm !== undefined ? updates.widthCm : existing.widthCm) : (Number(updates.widthCm ?? existing.widthCm) || 0);
            const thicknessCm = typeof Utils !== 'undefined' ? Utils.parseDecimal(updates.thicknessCm !== undefined ? updates.thicknessCm : existing.thicknessCm) : (Number(updates.thicknessCm ?? existing.thicknessCm) || 0);
            const pieceM2 = (lengthM > 0 && widthCm > 0 && typeof Utils !== 'undefined') ? Utils.calcPieceM2(lengthM, widthCm) : 0;
            const formattedSize = (lengthM > 0 && widthCm > 0 && typeof Utils !== 'undefined') ? Utils.formatDimensionsLabel(lengthM, widthCm, thicknessCm) : (updates.size || existing.size || '');
            dimPatch = {
                lengthM: lengthM > 0 ? lengthM : null,
                widthCm: widthCm > 0 ? widthCm : null,
                thicknessCm: thicknessCm > 0 ? thicknessCm : null,
                pieceM2,
                size: formattedSize,
                dimensions: formattedSize
            };
        }

        const nextPriceUnit = (updates.priceUnit || updates.unit)
            ? ((updates.priceUnit || updates.unit) === 'm²' ? 'm²' : 'dona')
            : (existing.priceUnit || existing.unit || 'dona');

        products[index] = {
            ...existing,
            ...updates,
            ...normPrices,
            ...dimPatch,
            unit: nextPriceUnit,
            priceUnit: nextPriceUnit,
            stock: updates.stock !== undefined ? Math.max(0, Math.round(Number(updates.stock) || 0)) : Math.max(0, Math.round(Number(existing.stock) || 0)),
            minStock: updates.minStock !== undefined ? Math.max(0, Math.round(Number(updates.minStock) || 0)) : existing.minStock,
            updatedAt: new Date().toISOString()
        };

        this._set(STORAGE_KEYS.PRODUCTS, products);
        return products[index];
    }

    migrateProductsM2() {
        try {
            if (this._getRaw(STORAGE_KEYS.MIGRATION_M2) === '1') return null;
            const products = this._get(STORAGE_KEYS.PRODUCTS);
            if (!Array.isArray(products) || products.length === 0) return null;

            // O'zgartirishdan oldin avtomatik zaxira nusxa saqlash
            if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS_BACKUP_PRE_M2)) {
                localStorage.setItem(STORAGE_KEYS.PRODUCTS_BACKUP_PRE_M2, JSON.stringify({
                    backedUpAt: new Date().toISOString(),
                    products
                }));
            }

            const unparsed = [];
            const migrated = products.map(p => {
                if (!p) return p;
                // Eski miqdor HAR DOIM dona (butun son) — bo'linmaydi va ko'paytirilmaydi!
                const safeStock = Math.max(0, Math.round(Number(p.stock) || 0));
                const priceUnit = (p.priceUnit || p.unit) === 'm²' ? 'm²' : 'dona';

                let lengthM = p.lengthM || null;
                let widthCm = p.widthCm || null;
                let thicknessCm = p.thicknessCm || null;
                let pieceM2 = Number(p.pieceM2) || 0;

                if (!(lengthM > 0 && widthCm > 0) && typeof Utils !== 'undefined' && typeof Utils.parseLegacySizeText === 'function') {
                    const parsed = Utils.parseLegacySizeText(p.size || p.dimensions || '');
                    if (parsed) {
                        lengthM = parsed.lengthM;
                        widthCm = parsed.widthCm;
                        thicknessCm = parsed.thicknessCm > 0 ? parsed.thicknessCm : null;
                        pieceM2 = Utils.calcPieceM2(lengthM, widthCm);
                    } else {
                        unparsed.push({ id: p.id, name: p.name, size: p.size || p.dimensions || '' });
                    }
                } else if (lengthM > 0 && widthCm > 0 && typeof Utils !== 'undefined') {
                    pieceM2 = Utils.calcPieceM2(lengthM, widthCm);
                }

                return {
                    ...p,
                    stock: safeStock,
                    unit: priceUnit,
                    priceUnit,
                    lengthM,
                    widthCm,
                    thicknessCm,
                    pieceM2
                };
            });

            this._set(STORAGE_KEYS.PRODUCTS, migrated);
            this._setRaw(STORAGE_KEYS.MIGRATION_M2, '1');
            if (typeof window !== 'undefined') {
                window._unparsedLegacyProducts = unparsed;
            }
            return { total: migrated.length, unparsed };
        } catch (e) {
            console.warn('migrateProductsM2 error:', e);
            return null;
        }
    }

    deleteProduct(id) {
        let products = this.getProducts();
        products = products.filter(p => p.id !== id);
        this._set(STORAGE_KEYS.PRODUCTS, products);
        return true;
    }

    // Ombordagi qoldiqni tezkor o'zgartirish (Kirim / Chiqim)
    adjustStock(id, quantityDelta, reason = '') {
        const product = this.getProductById(id);
        if (!product) return null;

        const delta = Number(quantityDelta) || 0;
        const newStock = Math.max(0, Math.round(Number(product.stock) || 0) + delta);
        const entry = {
            id: this._generateId('STK'),
            date: new Date().toISOString(),
            type: delta >= 0 ? 'in' : 'out',
            delta,
            stockAfter: newStock,
            reason: reason || (delta >= 0 ? 'Kirim' : 'Chiqim')
        };
        const prevHistory = Array.isArray(product.stockHistory) ? product.stockHistory : [];
        return this.updateProduct(id, {
            stock: newStock,
            stockHistory: [entry, ...prevHistory].slice(0, 100)
        });
    }

    // Kam qolgan tovarlarni olish
    getLowStockProducts() {
        return this.getProducts().filter(p => !p.isArchived && p.stock <= p.minStock);
    }

    // ==========================================
    // KATEGORIYALAR (CATEGORIES)
    // ==========================================
    getCategories() {
        const stored = this._get(STORAGE_KEYS.CATEGORIES);
        const palette = ['#2563eb', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#ef4444', '#14b8a6', '#6366f1'];
        const map = new Map();

        const baseList = (Array.isArray(stored) && stored.length > 0) ? stored : DEFAULT_CATEGORIES;
        baseList.forEach((c, idx) => {
            const name = typeof c === 'string' ? c.trim() : String((c && c.name) || '').trim();
            if (!name || map.has(name)) return;
            const color = (typeof c === 'object' && c && c.color) ? c.color : palette[idx % palette.length];
            map.set(name, { name, color });
        });

        const products = this.getProducts();
        products.forEach((p) => {
            const name = String(p.category || '').trim();
            if (name && !map.has(name)) {
                map.set(name, { name, color: palette[map.size % palette.length] });
            }
        });

        return Array.from(map.values());
    }

    saveCategories(list) {
        const clean = (Array.isArray(list) ? list : [])
            .map(c => ({ name: String((c && c.name) || '').trim(), color: (c && c.color) || '#2563eb' }))
            .filter(c => c.name);
        this._set(STORAGE_KEYS.CATEGORIES, clean);
        return clean;
    }

    addCategory(name, color = '#2563eb') {
        const trimmed = String(name || '').trim();
        if (!trimmed) return null;
        const cats = this.getCategories();
        const exists = cats.find(c => c.name.toLowerCase() === trimmed.toLowerCase());
        if (exists) {
            exists.color = color || exists.color;
            this.saveCategories(cats);
            return exists;
        }
        const entry = { name: trimmed, color: color || '#2563eb' };
        cats.push(entry);
        this.saveCategories(cats);
        return entry;
    }

    renameCategory(oldName, newName, newColor = null) {
        const cleanNew = String(newName || '').trim();
        if (!oldName || !cleanNew) return false;
        const cats = this.getCategories();
        const target = cats.find(c => c.name === oldName);
        if (target) {
            target.name = cleanNew;
            if (newColor) target.color = newColor;
        } else {
            cats.push({ name: cleanNew, color: newColor || '#2563eb' });
        }
        this.saveCategories(cats);

        const products = this.getProducts();
        let changed = false;
        products.forEach(p => {
            if (p.category === oldName) {
                p.category = cleanNew;
                changed = true;
            }
        });
        if (changed) this._set(STORAGE_KEYS.PRODUCTS, products);
        return true;
    }

    deleteCategory(name) {
        if (!name) return false;
        const cats = this.getCategories().filter(c => c.name !== name);
        this.saveCategories(cats);
        return true;
    }

    getCategoryColor(name) {
        const cats = this.getCategories();
        const found = cats.find(c => c.name === name);
        return found ? found.color : '#64748b';
    }


    // ==========================================
    // SAVDOLAR VA KASSA (SALES & POS)
    // ==========================================
    getSales() {
        const sales = this._get(STORAGE_KEYS.SALES);
        return Array.isArray(sales) ? sales : [];
    }

    getSaleById(idOrReceipt) {
        if (!idOrReceipt) return null;
        const sales = this.getSales();
        return sales.find(s => 
            s.id === idOrReceipt || 
            s.receiptNumber === idOrReceipt || 
            s.legacyReceiptNumber === idOrReceipt ||
            (s.receiptSequence && String(s.receiptSequence) === String(idOrReceipt))
        ) || null;
    }

    async addSale(saleData) {
        // Concurrency lock / mutex: parallel so'rovlar bitta raqam olib qolmasligini kafolatlaydi
        while (this._saleLock) {
            await new Promise(r => setTimeout(r, 20));
        }
        this._saleLock = true;

        try {
            const sales = this.getSales();
            const settings = this.getSettings();
            const rate = Number(saleData.exchangeRate) > 0 ? Number(saleData.exchangeRate) : this.getUsdRate();

            // Yagona, uzluksiz butun tizim bo'yicha ketma-ket counter
            const nextSeq = await this.getNextReceiptSequence();
            const receiptNumber = this._formatReceiptNumber(nextSeq);
            const internalId = saleData.id || `SALE-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

            const subtotal = Number(saleData.subtotal) || 0;
            const discount = Number(saleData.discount) || 0;
            const totalAmount = Number(saleData.totalAmount) || 0;
            const totalCost = Number(saleData.totalCost) || 0;
            const profit = saleData.profit !== undefined ? Number(saleData.profit) : (totalAmount - totalCost);

            const subtotalUsd = saleData.subtotalUsd !== undefined ? Number(saleData.subtotalUsd) : Math.round((subtotal / rate) * 100) / 100;
            const discountUsd = saleData.discountUsd !== undefined ? Number(saleData.discountUsd) : Math.round((discount / rate) * 100) / 100;
            const totalAmountUsd = saleData.totalAmountUsd !== undefined ? Number(saleData.totalAmountUsd) : Math.round((totalAmount / rate) * 100) / 100;
            const totalCostUsd = saleData.totalCostUsd !== undefined ? Number(saleData.totalCostUsd) : Math.round((totalCost / rate) * 100) / 100;
            const profitUsd = saleData.profitUsd !== undefined ? Number(saleData.profitUsd) : Math.round((profit / rate) * 100) / 100;

            const paymentMethod = saleData.paymentMethod || 'cash';
            const saleCurrency = (saleData.saleCurrency || 'UZS').toUpperCase();

            // Qarz summasini aniqlash ('debt' to'liq qarz, 'mixed' qisman qarz bo'lishi mumkin)
            let debtTotal = 0;
            let debtTotalUsd = 0;
            if (paymentMethod === 'debt') {
                debtTotal = totalAmount;
                debtTotalUsd = totalAmountUsd;
            } else if (paymentMethod === 'mixed' && Number(saleData.debtAmount) > 0) {
                debtTotal = Math.min(totalAmount, Number(saleData.debtAmount) || 0);
                debtTotalUsd = saleData.debtAmountUsd !== undefined
                    ? Number(saleData.debtAmountUsd)
                    : Math.round((debtTotal / rate) * 100) / 100;
            }

            const paidAmount = Math.max(0, totalAmount - debtTotal);
            const paidAmountUsd = Math.max(0, Math.round((totalAmountUsd - debtTotalUsd) * 100) / 100);

            const newSale = {
                id: internalId,
                receiptSequence: nextSeq,
                receiptNumber: receiptNumber,
                legacyReceiptNumber: saleData.legacyReceiptNumber || null,
                date: saleData.date || new Date().toISOString(),
                customerId: saleData.customerId || null,
                customerName: saleData.customerName || 'Chakana xaridor',
                customerPhone: saleData.customerPhone || '',
                items: saleData.items || [],
                saleCurrency,
                exchangeRate: rate,
                subtotal,
                subtotalUsd,
                discount,
                discountUsd,
                totalAmount,
                totalAmountUsd,
                totalCost,
                totalCostUsd,
                profit,
                profitUsd,
                paidAmount,
                paidAmountUsd,
                debtTotal,
                debtTotalUsd,
                debtPaid: 0,
                debtPaidUsd: 0,
                isDebtPaid: debtTotal <= 0,
                paymentMethod,
                paymentBreakdown: saleData.paymentBreakdown || null,
                seller: saleData.seller || settings.sellerName || 'Kassir',
                notes: saleData.notes || '',
                status: 'completed'
            };

            // 2. Ombordagi mahsulotlar qoldig'ini kamaytirish
            newSale.items.forEach(item => {
                const product = this.getProductById(item.productId);
                if (product) {
                    const updatedStock = Math.max(0, product.stock - Number(item.quantity));
                    this.updateProduct(product.id, { stock: updatedStock });
                }
            });

            // 3. Mijozni bog'lash (yoki telefon orqali topish/yaratish) va statistikasini yangilash
            let resolvedCustomer = null;
            if (newSale.customerId) {
                resolvedCustomer = this.getCustomerById(newSale.customerId);
            } else if (newSale.customerName && newSale.customerPhone && newSale.customerName !== 'Chakana xaridor') {
                resolvedCustomer = this.getCustomers().find(c => c.phone === newSale.customerPhone);
                if (!resolvedCustomer) {
                    resolvedCustomer = this.addCustomer({
                        name: newSale.customerName,
                        phone: newSale.customerPhone,
                        totalSpent: 0,
                        ordersCount: 0,
                        debt: 0,
                        lastPurchase: newSale.date,
                        notes: "Kassa orqali avtomatik kiritilgan mijoz."
                    });
                }
                newSale.customerId = resolvedCustomer.id;
            }

            // 4. Savdolar ro'yxatiga qo'shish (eng yangi savdo birinchi o'rinda)
            sales.unshift(newSale);
            this._set(STORAGE_KEYS.SALES, sales);

            // 5. Mijoz balansi va qarzini sinxronlash
            if (resolvedCustomer) {
                this.updateCustomer(resolvedCustomer.id, {
                    totalSpent: (resolvedCustomer.totalSpent || 0) + newSale.totalAmount,
                    ordersCount: (resolvedCustomer.ordersCount || 0) + 1,
                    debt: Math.max(0, (Number(resolvedCustomer.debt) || 0) + debtTotal),
                    lastPurchase: newSale.date
                });
                this.syncCustomerDebtField(resolvedCustomer.id);
            }

            return newSale;
        } finally {
            this._saleLock = false;
        }
    }

    // Savdoni to'liq yoki qisman qaytarish (Vozvrat)
    returnSaleItems(saleId, itemsToReturn = null, reason = '') {
        const sales = this.getSales();
        const saleIndex = sales.findIndex(s => s.id === saleId || s.receiptNumber === saleId);
        if (saleIndex === -1) return null;

        const sale = sales[saleIndex];
        if (sale.status === 'refunded') return null;

        const rate = Number(sale.exchangeRate) > 0 ? Number(sale.exchangeRate) : this.getUsdRate();
        const nowIso = new Date().toISOString();
        const saleItems = Array.isArray(sale.items) ? sale.items.map(i => ({ ...i })) : [];

        // Agar itemsToReturn ko'rsatilmagan bo'lsa -> qolgan barcha tovarlar qaytariladi
        let normalizedReturns = [];
        if (!Array.isArray(itemsToReturn) || itemsToReturn.length === 0) {
            saleItems.forEach((item, idx) => {
                const avail = Math.max(0, (Number(item.quantity) || 0) - (Number(item.returnedQuantity) || 0));
                if (avail > 0) {
                    normalizedReturns.push({ index: idx, quantity: avail });
                }
            });
        } else {
            normalizedReturns = itemsToReturn
                .map(r => ({
                    index: typeof r.index === 'number' ? r.index : saleItems.findIndex(si => si.productId === r.productId),
                    quantity: Number(r.quantity) || 0
                }))
                .filter(r => r.index >= 0 && r.index < saleItems.length && r.quantity > 0);
        }

        if (normalizedReturns.length === 0) return null;

        const returnedLineDetails = [];
        let returnedGross = 0;
        let returnedCost = 0;

        normalizedReturns.forEach(({ index, quantity }) => {
            const item = saleItems[index];
            const alreadyRet = Number(item.returnedQuantity) || 0;
            const maxAvail = Math.max(0, (Number(item.quantity) || 0) - alreadyRet);
            const qty = Math.min(maxAvail, quantity);
            if (qty <= 0) return;

            item.returnedQuantity = alreadyRet + qty;

            // Tovarni omborga qaytarish
            const product = this.getProductById(item.productId);
            if (product) {
                this.updateProduct(product.id, {
                    stock: (Number(product.stock) || 0) + qty
                });
            }

            const unitSell = Number(item.sellPrice) || (Number(item.quantity) > 0 ? (Number(item.total) || 0) / Number(item.quantity) : 0);
            const unitBuy = Number(item.buyPrice) || 0;
            const calcRef = product || item;
            const lineTotal = typeof Utils !== 'undefined' && typeof Utils.calcLineAmount === 'function'
                ? Math.round(Utils.calcLineAmount(calcRef, qty, unitSell))
                : Math.round(unitSell * qty);
            const lineCost = typeof Utils !== 'undefined' && typeof Utils.calcLineAmount === 'function'
                ? Math.round(Utils.calcLineAmount(calcRef, qty, unitBuy))
                : Math.round(unitBuy * qty);
            const lineTotalUsd = Math.round((lineTotal / rate) * 100) / 100;

            returnedGross += lineTotal;
            returnedCost += lineCost;

            returnedLineDetails.push({
                productId: item.productId,
                productName: item.productName,
                category: item.category || '',
                unit: item.unit || 'dona',
                quantity: qty,
                sellPrice: unitSell,
                sellPriceUsd: Math.round((unitSell / rate) * 100) / 100,
                total: lineTotal,
                totalUsd: lineTotalUsd
            });
        });

        if (returnedLineDetails.length === 0) return null;

        // Proporsional chegirma ulushini hisoblash
        const subtotal = Number(sale.subtotal) || saleItems.reduce((s, i) => s + (Number(i.total) || 0), 0);
        const discountRatio = subtotal > 0 ? Math.max(0, (subtotal - (Number(sale.discount) || 0)) / subtotal) : 1;
        const returnedTotal = Math.min(
            Math.max(0, (Number(sale.totalAmount) || 0) - (Number(sale.returnedTotal) || 0)),
            Math.round(returnedGross * discountRatio)
        );
        const returnedTotalUsd = Math.round((returnedTotal / rate) * 100) / 100;

        // Hamma tovar qaytarilgan-qaytarilmaganini tekshirish
        const isFullyReturned = saleItems.every(i => (Number(i.returnedQuantity) || 0) >= (Number(i.quantity) || 0));

        sale.items = saleItems;
        sale.returnedTotal = (Number(sale.returnedTotal) || 0) + returnedTotal;
        sale.returnedTotalUsd = Math.round(((sale.returnedTotal) / rate) * 100) / 100;

        const customer = sale.customerId
            ? this.getCustomerById(sale.customerId)
            : (sale.customerPhone ? this.getCustomers().find(c => c.phone === sale.customerPhone) : null);

        if (isFullyReturned) {
            sale.status = 'refunded';
            sale.refundedAt = nowIso;
            sale.debtPaid = Number(sale.debtTotal ?? (sale.paymentMethod === 'debt' ? sale.totalAmount : 0)) || 0;
            sale.isDebtPaid = true;
        } else {
            sale.hasPartialReturn = true;
            sale.lastReturnAt = nowIso;
            const prevDebtTotal = Number(sale.debtTotal ?? (sale.paymentMethod === 'debt' ? sale.totalAmount : 0)) || 0;
            const prevDebtPaid = Number(sale.debtPaid) || 0;
            const openDebt = Math.max(0, prevDebtTotal - prevDebtPaid);
            if (openDebt > 0) {
                const debtReduction = Math.min(openDebt, returnedTotal);
                sale.debtTotal = Math.max(prevDebtPaid, prevDebtTotal - debtReduction);
                sale.debtTotalUsd = Math.round((sale.debtTotal / rate) * 100) / 100;
                if (sale.debtTotal <= prevDebtPaid) sale.isDebtPaid = true;
            }
        }

        sales[saleIndex] = sale;
        this._set(STORAGE_KEYS.SALES, sales);

        // Return (Vozvrat) yozuvini saqlash
        const returnRecord = {
            id: this._generateId('RET'),
            saleId: sale.id,
            receiptNumber: sale.receiptNumber || this._formatReceiptNumber(sale.receiptSequence) || sale.id,
            date: nowIso,
            customerId: customer ? customer.id : (sale.customerId || null),
            customerName: sale.customerName || (customer ? customer.name : 'Chakana xaridor'),
            customerPhone: sale.customerPhone || (customer ? customer.phone : ''),
            currency: (sale.saleCurrency || 'UZS').toUpperCase(),
            exchangeRate: rate,
            items: returnedLineDetails,
            totalQuantity: returnedLineDetails.reduce((s, i) => s + i.quantity, 0),
            totalAmount: returnedTotal,
            totalAmountUsd: returnedTotalUsd,
            reason: reason || (isFullyReturned ? "To'liq chek qaytarish (Vozvrat)" : "Qisman tovar qaytarish (Vozvrat)")
        };

        const returnsList = this.getReturns();
        returnsList.unshift(returnRecord);
        this._set(STORAGE_KEYS.RETURNS, returnsList);

        // Mijoz hisobini yangilash
        if (customer) {
            this.updateCustomer(customer.id, {
                totalSpent: Math.max(0, (Number(customer.totalSpent) || 0) - returnedTotal),
                ordersCount: isFullyReturned ? Math.max(0, (Number(customer.ordersCount) || 1) - 1) : (Number(customer.ordersCount) || 0)
            });
            this.syncCustomerDebtField(customer.id);
        }

        return returnRecord;
    }

    // Savdoni bekor qilish / To'liq qaytarish (Refund / Return)
    refundSale(saleId, reason = '') {
        return Boolean(this.returnSaleItems(saleId, null, reason));
    }

    // Mavjud savdo ma'lumotlarini qisman yangilash
    updateSale(saleId, updates) {
        const sales = this.getSales();
        const saleIndex = sales.findIndex(s => s.id === saleId || s.receiptNumber === saleId);
        if (saleIndex === -1) return null;

        sales[saleIndex] = {
            ...sales[saleIndex],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        this._set(STORAGE_KEYS.SALES, sales);
        return sales[saleIndex];
    }

    // Nasiya savdosi to'lov holatini almashtirish (To'landi / Nasiya Qarz)
    toggleSaleDebtStatus(saleId) {
        const sale = this.getSaleById(saleId);
        if (!sale || sale.paymentMethod !== 'debt') return null;

        const rate = Number(sale.exchangeRate) > 0 ? Number(sale.exchangeRate) : this.getUsdRate();
        const isCurrentlyPaid = Boolean(sale.isDebtPaid);
        const newPaidStatus = !isCurrentlyPaid;
        const saleDebtTotal = Number(sale.debtTotal ?? sale.totalAmount) || 0;
        const saleDebtTotalUsd = Number(sale.debtTotalUsd ?? Math.round((saleDebtTotal / rate) * 100) / 100) || 0;

        const customer = sale.customerId
            ? this.getCustomerById(sale.customerId)
            : (sale.customerPhone ? this.getCustomers().find(c => c.phone === sale.customerPhone) : null);

        // Payment log yangilash
        let globalPayments = this.getDebtPayments();
        if (newPaidStatus) {
            const alreadyPaid = Number(sale.debtPaid) || 0;
            const payDelta = Math.max(0, saleDebtTotal - alreadyPaid);
            if (payDelta > 0) {
                const payEntry = {
                    id: this._generateId('PAY'),
                    targetUid: `sale:${sale.id}`,
                    saleId: sale.id,
                    receiptNumber: sale.receiptNumber || sale.id,
                    customerId: customer ? customer.id : (sale.customerId || null),
                    customerName: sale.customerName || (customer ? customer.name : 'Mijoz'),
                    customerPhone: sale.customerPhone || (customer ? customer.phone : ''),
                    currency: (sale.saleCurrency || 'UZS').toUpperCase(),
                    exchangeRate: rate,
                    amount: payDelta,
                    amountUsd: Math.round((payDelta / rate) * 100) / 100,
                    paymentMethod: 'cash',
                    date: new Date().toISOString(),
                    note: `${sale.receiptNumber || sale.id}-sonli chek bo'yicha nasiya to'landi (berildi)`
                };
                globalPayments.unshift(payEntry);
                this._set(STORAGE_KEYS.DEBT_PAYMENTS, globalPayments);
                if (customer) {
                    const custPayments = Array.isArray(customer.debtPayments) ? [...customer.debtPayments] : [];
                    custPayments.unshift(payEntry);
                    this.updateCustomer(customer.id, { debtPayments: custPayments });
                }
            }
        } else {
            globalPayments = globalPayments.filter(p => p.saleId !== sale.id);
            this._set(STORAGE_KEYS.DEBT_PAYMENTS, globalPayments);
            if (customer) {
                const custPayments = (Array.isArray(customer.debtPayments) ? customer.debtPayments : []).filter(p => p.saleId !== sale.id);
                this.updateCustomer(customer.id, { debtPayments: custPayments });
            }
        }

        const updatedSale = this.updateSale(sale.id, {
            debtTotal: saleDebtTotal,
            debtTotalUsd: saleDebtTotalUsd,
            debtPaid: newPaidStatus ? saleDebtTotal : 0,
            debtPaidUsd: newPaidStatus ? saleDebtTotalUsd : 0,
            isDebtPaid: newPaidStatus,
            debtPaidAt: newPaidStatus ? new Date().toISOString() : null
        });

        if (customer) {
            this.syncCustomerDebtField(customer.id);
        }
        return updatedSale;
    }

    // ==========================================
    // QAYTARISHLAR / VOZVRAT (RETURNS)
    // ==========================================
    getReturns() {
        const ret = this._get(STORAGE_KEYS.RETURNS);
        return Array.isArray(ret) ? ret : [];
    }

    // ==========================================
    // QARZLAR VA TO'LOVLAR (DEBTS LEDGER)
    // ==========================================
    getDebts() {
        const debts = this._get(STORAGE_KEYS.DEBTS);
        return Array.isArray(debts) ? debts : [];
    }

    getDebtPayments() {
        const payments = this._get(STORAGE_KEYS.DEBT_PAYMENTS);
        return Array.isArray(payments) ? payments : [];
    }

    // Savdo qarz cheklari + qo'lda kiritilgan qarzlar bitta yagona ro'yxatda
    getUnifiedDebtEntries() {
        const rate = this.getUsdRate();
        const nowMs = Date.now();
        const customersById = new Map(this.getCustomers().map(c => [c.id, c]));
        const entries = [];

        // 1. Savdo bo'yicha qarz cheklari
        this.getSales().forEach(sale => {
            if (!sale || sale.status === 'refunded') return;
            const hasDebt = sale.paymentMethod === 'debt' || (Number(sale.debtTotal) || 0) > 0;
            if (!hasDebt) return;

            const saleRate = Number(sale.exchangeRate) > 0 ? Number(sale.exchangeRate) : rate;
            const cur = (sale.saleCurrency || 'UZS').toUpperCase();
            const originalUzs = Number(sale.debtTotal ?? sale.totalAmount) || 0;
            const originalUsd = Number(sale.debtTotalUsd ?? Math.round((originalUzs / saleRate) * 100) / 100) || 0;
            const paidUzs = sale.isDebtPaid ? originalUzs : Math.min(originalUzs, Number(sale.debtPaid) || 0);
            const paidUsd = sale.isDebtPaid ? originalUsd : Math.min(originalUsd, Number(sale.debtPaidUsd ?? Math.round((paidUzs / saleRate) * 100) / 100) || 0);
            const remainingUzs = Math.max(0, Math.round(originalUzs - paidUzs));
            const remainingUsd = Math.max(0, Math.round((originalUsd - paidUsd) * 100) / 100);
            const cust = sale.customerId ? customersById.get(sale.customerId) : null;
            const dtMs = new Date(sale.date || sale.createdAt || nowMs).getTime();
            const ageDays = Math.max(0, Math.floor((nowMs - dtMs) / (1000 * 60 * 60 * 24)));

            entries.push({
                uid: `sale:${sale.id}`,
                sourceType: 'sale',
                sourceId: sale.id,
                receiptNumber: sale.receiptNumber || this._formatReceiptNumber(sale.receiptSequence) || sale.id,
                customerId: sale.customerId || (cust ? cust.id : null),
                customerName: (cust && cust.name) || sale.customerName || 'Mijoz',
                customerPhone: (cust && cust.phone) || sale.customerPhone || '',
                currency: cur === 'USD' ? 'USD' : 'UZS',
                exchangeRate: saleRate,
                originalUzs,
                originalUsd,
                paidUzs,
                paidUsd,
                remainingUzs,
                remainingUsd,
                isPaid: Boolean(sale.isDebtPaid) || remainingUzs <= 0,
                date: sale.date || sale.createdAt,
                ageDays,
                note: sale.notes || `${sale.receiptNumber || sale.id}-sonli savdo cheki bo'yicha qarz`
            });
        });

        // 2. Qo'lda kiritilgan qarzlar
        this.getDebts().forEach(d => {
            if (!d) return;
            const dRate = Number(d.exchangeRate) > 0 ? Number(d.exchangeRate) : rate;
            const cur = (d.currency || 'UZS').toUpperCase();
            const originalUzs = Number(d.amount) || 0;
            const originalUsd = Number(d.amountUsd ?? Math.round((originalUzs / dRate) * 100) / 100) || 0;
            const paidUzs = d.status === 'paid' ? originalUzs : Math.min(originalUzs, Number(d.paidAmount) || 0);
            const paidUsd = d.status === 'paid' ? originalUsd : Math.min(originalUsd, Number(d.paidAmountUsd ?? Math.round((paidUzs / dRate) * 100) / 100) || 0);
            const remainingUzs = Math.max(0, Math.round(originalUzs - paidUzs));
            const remainingUsd = Math.max(0, Math.round((originalUsd - paidUsd) * 100) / 100);
            const cust = d.customerId ? customersById.get(d.customerId) : null;
            const dtMs = new Date(d.date || d.createdAt || nowMs).getTime();
            const ageDays = Math.max(0, Math.floor((nowMs - dtMs) / (1000 * 60 * 60 * 24)));

            entries.push({
                uid: `manual:${d.id}`,
                sourceType: 'manual',
                sourceId: d.id,
                receiptNumber: d.legacyBalance ? 'Qoldiq' : (d.receiptNumber || "Qo'lda"),
                customerId: d.customerId || null,
                customerName: (cust && cust.name) || d.customerName || 'Mijoz',
                customerPhone: (cust && cust.phone) || d.customerPhone || '',
                currency: cur === 'USD' ? 'USD' : 'UZS',
                exchangeRate: dRate,
                originalUzs,
                originalUsd,
                paidUzs,
                paidUsd,
                remainingUzs,
                remainingUsd,
                isPaid: d.status === 'paid' || remainingUzs <= 0,
                date: d.date || d.createdAt,
                ageDays,
                note: d.note || "Qo'lda kiritilgan qarz",
                legacyBalance: Boolean(d.legacyBalance)
            });
        });

        return entries;
    }

    syncCustomerDebtField(customerId) {
        if (!customerId) return null;
        const customer = this.getCustomerById(customerId);
        if (!customer) return null;

        const entries = this.getUnifiedDebtEntries().filter(e =>
            e.customerId === customerId ||
            (!e.customerId && customer.phone && e.customerPhone === customer.phone)
        );
        const totalOpenUzs = entries.reduce((sum, e) => sum + (e.isPaid ? 0 : e.remainingUzs), 0);
        const totalOpenUsd = Math.round(entries.reduce((sum, e) => sum + (e.isPaid ? 0 : e.remainingUsd), 0) * 100) / 100;

        return this.updateCustomer(customer.id, {
            debt: Math.max(0, Math.round(totalOpenUzs)),
            debtUsd: Math.max(0, totalOpenUsd)
        });
    }

    addManualDebt(debtData) {
        const rate = this.getUsdRate();
        const cur = (debtData.currency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        const rawAmt = Number(debtData.rawAmount ?? debtData.amount ?? 0) || 0;
        if (rawAmt <= 0) return null;

        const amountUzs = cur === 'USD' ? Math.round(rawAmt * rate) : Math.round(rawAmt);
        const amountUsd = cur === 'USD' ? Math.round(rawAmt * 100) / 100 : Math.round((amountUzs / rate) * 100) / 100;

        let customer = debtData.customerId ? this.getCustomerById(debtData.customerId) : null;
        const cName = (debtData.customerName || (customer && customer.name) || '').trim();
        const cPhone = (debtData.customerPhone || (customer && customer.phone) || '').trim();

        if (!customer && cName) {
            if (cPhone) {
                customer = this.getCustomers().find(c => c.phone === cPhone) || null;
            }
            if (!customer) {
                customer = this.addCustomer({
                    name: cName,
                    phone: cPhone,
                    shopName: debtData.shopName || '',
                    address: debtData.address || '',
                    notes: "Qarz daftari orqali qo'shilgan mijoz"
                });
            }
        }

        const newDebt = {
            id: debtData.id || this._generateId('DEBT'),
            customerId: customer ? customer.id : null,
            customerName: customer ? customer.name : (cName || 'Mijoz'),
            customerPhone: customer ? customer.phone : cPhone,
            currency: cur,
            exchangeRate: rate,
            amount: amountUzs,
            amountUsd: amountUsd,
            paidAmount: 0,
            paidAmountUsd: 0,
            status: 'open',
            date: debtData.date || new Date().toISOString(),
            note: (debtData.note || '').trim(),
            legacyBalance: Boolean(debtData.legacyBalance),
            createdAt: new Date().toISOString()
        };

        const debts = this.getDebts();
        debts.unshift(newDebt);
        this._set(STORAGE_KEYS.DEBTS, debts);

        if (customer) {
            this.syncCustomerDebtField(customer.id);
        }
        return newDebt;
    }

    // Qarz to'lovini qayd etish (bitta qarz, mijoz bo'yicha FIFO, yoki tanlangan qarzlar ro'yxati)
    payDebtTarget({ customerId = null, targetUids = null, payAmount = 0, payCurrency = 'UZS', paymentMethod = 'cash', note = '', payFullSelected = false }) {
        const rate = this.getUsdRate();
        const cur = (payCurrency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        let budgetUzs = payFullSelected ? Number.MAX_SAFE_INTEGER : (cur === 'USD' ? Math.round((Number(payAmount) || 0) * rate) : Math.round(Number(payAmount) || 0));

        if (!payFullSelected && budgetUzs <= 0) return null;

        let openEntries = this.getUnifiedDebtEntries().filter(e => !e.isPaid && e.remainingUzs > 0);
        if (Array.isArray(targetUids) && targetUids.length > 0) {
            const set = new Set(targetUids);
            openEntries = openEntries.filter(e => set.has(e.uid));
        } else if (customerId) {
            const customer = this.getCustomerById(customerId);
            openEntries = openEntries.filter(e =>
                e.customerId === customerId ||
                (!e.customerId && customer && customer.phone && e.customerPhone === customer.phone)
            );
        }

        if (openEntries.length === 0) return null;

        // Eng eski qarzdan boshlab yopamiz (FIFO)
        openEntries.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));

        const sales = this.getSales();
        const debts = this.getDebts();
        const payments = this.getDebtPayments();
        const touchedCustomerIds = new Set();
        let totalAppliedUzs = 0;
        let totalAppliedUsd = 0;
        const nowIso = new Date().toISOString();
        let salesTouched = false;
        let debtsTouched = false;

        openEntries.forEach(entry => {
            if (budgetUzs <= 0) return;
            const applyUzs = payFullSelected ? entry.remainingUzs : Math.min(entry.remainingUzs, budgetUzs);
            if (applyUzs <= 0) return;

            const entryRate = entry.exchangeRate || rate;
            const applyUsd = Math.round((applyUzs / entryRate) * 100) / 100;
            const fullyClosed = applyUzs >= entry.remainingUzs;

            if (entry.sourceType === 'sale') {
                const idx = sales.findIndex(s => s.id === entry.sourceId);
                if (idx !== -1) {
                    const s = sales[idx];
                    const dTotal = Number(s.debtTotal ?? s.totalAmount) || 0;
                    const dTotalUsd = Number(s.debtTotalUsd ?? Math.round((dTotal / entryRate) * 100) / 100) || 0;
                    const newPaid = fullyClosed ? dTotal : Math.min(dTotal, (Number(s.debtPaid) || 0) + applyUzs);
                    const newPaidUsd = fullyClosed ? dTotalUsd : Math.min(dTotalUsd, (Number(s.debtPaidUsd) || 0) + applyUsd);
                    sales[idx] = {
                        ...s,
                        debtTotal: dTotal,
                        debtTotalUsd: dTotalUsd,
                        debtPaid: newPaid,
                        debtPaidUsd: newPaidUsd,
                        isDebtPaid: fullyClosed || newPaid >= dTotal,
                        debtPaidAt: (fullyClosed || newPaid >= dTotal) ? nowIso : (s.debtPaidAt || null),
                        updatedAt: nowIso
                    };
                    salesTouched = true;
                }
            } else {
                const idx = debts.findIndex(d => d.id === entry.sourceId);
                if (idx !== -1) {
                    const d = debts[idx];
                    const newPaid = fullyClosed ? d.amount : Math.min(d.amount, (Number(d.paidAmount) || 0) + applyUzs);
                    const newPaidUsd = fullyClosed ? d.amountUsd : Math.min(d.amountUsd, (Number(d.paidAmountUsd) || 0) + applyUsd);
                    debts[idx] = {
                        ...d,
                        paidAmount: newPaid,
                        paidAmountUsd: newPaidUsd,
                        status: (fullyClosed || newPaid >= d.amount) ? 'paid' : 'open',
                        paidAt: (fullyClosed || newPaid >= d.amount) ? nowIso : (d.paidAt || null),
                        updatedAt: nowIso
                    };
                    debtsTouched = true;
                }
            }

            const paymentRecord = {
                id: this._generateId('PAY'),
                targetUid: entry.uid,
                saleId: entry.sourceType === 'sale' ? entry.sourceId : null,
                debtId: entry.sourceType === 'manual' ? entry.sourceId : null,
                receiptNumber: entry.receiptNumber || '',
                customerId: entry.customerId || null,
                customerName: entry.customerName || 'Mijoz',
                customerPhone: entry.customerPhone || '',
                currency: cur,
                exchangeRate: rate,
                amount: applyUzs,
                amountUsd: cur === 'USD' ? Math.round((applyUzs / rate) * 100) / 100 : applyUsd,
                paymentMethod: paymentMethod || 'cash',
                date: nowIso,
                note: note || (entry.receiptNumber ? `${entry.receiptNumber} chek qarzi to'lovi` : 'Qarz to\'lovi')
            };
            payments.unshift(paymentRecord);

            if (entry.customerId) {
                const cust = this.getCustomerById(entry.customerId);
                if (cust) {
                    const custPayments = Array.isArray(cust.debtPayments) ? [...cust.debtPayments] : [];
                    custPayments.unshift(paymentRecord);
                    this.updateCustomer(cust.id, { debtPayments: custPayments });
                    touchedCustomerIds.add(cust.id);
                }
            }

            if (!payFullSelected) budgetUzs -= applyUzs;
            totalAppliedUzs += applyUzs;
            totalAppliedUsd = Math.round((totalAppliedUsd + applyUsd) * 100) / 100;
        });

        if (salesTouched) this._set(STORAGE_KEYS.SALES, sales);
        if (debtsTouched) this._set(STORAGE_KEYS.DEBTS, debts);
        this._set(STORAGE_KEYS.DEBT_PAYMENTS, payments);

        touchedCustomerIds.forEach(cid => this.syncCustomerDebtField(cid));

        return {
            paidUzs: totalAppliedUzs,
            paidUsd: totalAppliedUsd,
            closedCount: openEntries.length
        };
    }

    // ==========================================
    // MIJOZLAR (CUSTOMERS)
    // ==========================================
    getCustomers() {
        return this._get(STORAGE_KEYS.CUSTOMERS);
    }

    getCustomerById(id) {
        return this.getCustomers().find(c => c.id === id) || null;
    }

    addCustomer(customerData) {
        const customers = this.getCustomers();
        const newCustomer = {
            id: customerData.id || this._generateId('CUST'),
            name: customerData.name || '',
            phone: customerData.phone || '',
            shopName: customerData.shopName || '',
            address: customerData.address || '',
            status: customerData.status || 'active',
            debt: Math.max(0, Number(customerData.debt) || 0),
            debtUsd: Math.max(0, Number(customerData.debtUsd) || 0),
            totalSpent: Number(customerData.totalSpent) || 0,
            ordersCount: Number(customerData.ordersCount) || 0,
            lastPurchase: customerData.lastPurchase || null,
            notes: customerData.notes || '',
            debtPayments: Array.isArray(customerData.debtPayments) ? customerData.debtPayments : [],
            createdAt: new Date().toISOString()
        };
        customers.unshift(newCustomer);
        this._set(STORAGE_KEYS.CUSTOMERS, customers);
        return newCustomer;
    }

    payCustomerDebt(customerId, amount, note = '', payCurrency = 'UZS') {
        const res = this.payDebtTarget({
            customerId,
            payAmount: amount,
            payCurrency,
            note
        });
        if (!res) return null;
        const customer = this.getCustomerById(customerId);
        return {
            customer,
            paid: res.paidUzs,
            paidUsd: res.paidUsd,
            remainingDebt: customer ? (Number(customer.debt) || 0) : 0
        };
    }

    updateCustomer(id, updates) {
        const customers = this.getCustomers();
        const index = customers.findIndex(c => c.id === id);
        if (index === -1) return null;

        customers[index] = {
            ...customers[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        this._set(STORAGE_KEYS.CUSTOMERS, customers);
        return customers[index];
    }

    deleteCustomer(id) {
        let customers = this.getCustomers();
        customers = customers.filter(c => c.id !== id);
        this._set(STORAGE_KEYS.CUSTOMERS, customers);
        return true;
    }

    // ==========================================
    // TA'MINOTCHILAR (SUPPLIERS)
    // ==========================================
    getSuppliers() {
        return this._get(STORAGE_KEYS.SUPPLIERS);
    }

    getSupplierById(id) {
        return this.getSuppliers().find(s => s.id === id) || null;
    }

    addSupplier(supplierData) {
        const suppliers = this.getSuppliers();
        const newSupplier = {
            id: supplierData.id || this._generateId('SUP'),
            name: supplierData.name || '',
            contactPerson: supplierData.contactPerson || '',
            phone: supplierData.phone || '',
            company: supplierData.company || '',
            productTypes: supplierData.productTypes || '',
            address: supplierData.address || '',
            notes: supplierData.notes || '',
            createdAt: new Date().toISOString()
        };
        suppliers.unshift(newSupplier);
        this._set(STORAGE_KEYS.SUPPLIERS, suppliers);
        return newSupplier;
    }

    updateSupplier(id, updates) {
        const suppliers = this.getSuppliers();
        const index = suppliers.findIndex(s => s.id === id);
        if (index === -1) return null;

        suppliers[index] = {
            ...suppliers[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        this._set(STORAGE_KEYS.SUPPLIERS, suppliers);
        return suppliers[index];
    }

    deleteSupplier(id) {
        let suppliers = this.getSuppliers();
        suppliers = suppliers.filter(s => s.id !== id);
        this._set(STORAGE_KEYS.SUPPLIERS, suppliers);
        return true;
    }

    // ==========================================
    // XARAJATLAR (EXPENSES)
    // ==========================================
    getExpenses() {
        return this._get(STORAGE_KEYS.EXPENSES);
    }

    getExpenseById(id) {
        return this.getExpenses().find(e => e.id === id) || null;
    }

    addExpense(expenseData) {
        const expenses = this.getExpenses();
        const rate = this.getUsdRate();
        const cur = (expenseData.currency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        const rawAmt = Number(expenseData.rawAmount ?? expenseData.amount) || 0;
        const amountUzs = cur === 'USD' ? Math.round(rawAmt * rate) : Math.round(rawAmt);
        const amountUsd = cur === 'USD' ? Math.round(rawAmt * 100) / 100 : Math.round((amountUzs / rate) * 100) / 100;

        const newExpense = {
            id: expenseData.id || this._generateId('EXP'),
            title: expenseData.title || '',
            category: expenseData.category || 'Boshqa',
            currency: cur,
            exchangeRate: rate,
            amount: amountUzs,
            amountUsd: amountUsd,
            date: expenseData.date || this._getTodayDate(),
            note: expenseData.note || '',
            createdAt: new Date().toISOString()
        };
        expenses.unshift(newExpense);
        this._set(STORAGE_KEYS.EXPENSES, expenses);
        return newExpense;
    }

    updateExpense(id, updates) {
        const expenses = this.getExpenses();
        const index = expenses.findIndex(e => e.id === id);
        if (index === -1) return null;

        const existing = expenses[index];
        const rate = this.getUsdRate();
        const cur = (updates.currency || existing.currency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        let amountUzs = existing.amount;
        let amountUsd = existing.amountUsd ?? Math.round((amountUzs / rate) * 100) / 100;

        if (updates.rawAmount !== undefined || updates.amount !== undefined || updates.currency !== undefined) {
            const rawAmt = Number(updates.rawAmount ?? updates.amount ?? existing.amount) || 0;
            amountUzs = cur === 'USD' ? Math.round(rawAmt * rate) : Math.round(rawAmt);
            amountUsd = cur === 'USD' ? Math.round(rawAmt * 100) / 100 : Math.round((amountUzs / rate) * 100) / 100;
        }

        expenses[index] = {
            ...existing,
            ...updates,
            currency: cur,
            exchangeRate: rate,
            amount: amountUzs,
            amountUsd: amountUsd,
            updatedAt: new Date().toISOString()
        };
        this._set(STORAGE_KEYS.EXPENSES, expenses);
        return expenses[index];
    }

    deleteExpense(id) {
        let expenses = this.getExpenses();
        expenses = expenses.filter(e => e.id !== id);
        this._set(STORAGE_KEYS.EXPENSES, expenses);
        return true;
    }

    // Mavjud eski qaytarishlar, qarzlar va mijoz to'lovlarini xavfsiz sinxronlash (v2 migratsiya)
    migrateV2() {
        try {
            if (this._getRaw(STORAGE_KEYS.MIGRATION_V2) === '1') return;

            const rate = this.getUsdRate();
            const sales = this.getSales();
            const returns = this.getReturns();
            const existingRetSaleIds = new Set(returns.map(r => r.saleId));
            let returnsTouched = false;

            // 1. Oldindan 'refunded' bo'lgan savdolarni bozor_returns ga o'tkazish
            sales.forEach(s => {
                if (s && s.status === 'refunded' && !existingRetSaleIds.has(s.id)) {
                    const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
                    returns.push({
                        id: this._generateId('RET'),
                        saleId: s.id,
                        receiptNumber: s.receiptNumber || this._formatReceiptNumber(s.receiptSequence) || s.id,
                        date: s.refundedAt || s.date || new Date().toISOString(),
                        customerId: s.customerId || null,
                        customerName: s.customerName || 'Chakana xaridor',
                        customerPhone: s.customerPhone || '',
                        currency: (s.saleCurrency || 'UZS').toUpperCase(),
                        exchangeRate: sRate,
                        items: (s.items || []).map(i => ({
                            productId: i.productId,
                            productName: i.productName,
                            category: i.category || '',
                            unit: i.unit || 'dona',
                            quantity: Number(i.quantity) || 0,
                            sellPrice: Number(i.sellPrice) || 0,
                            sellPriceUsd: Math.round(((Number(i.sellPrice) || 0) / sRate) * 100) / 100,
                            total: Number(i.total) || 0,
                            totalUsd: Math.round(((Number(i.total) || 0) / sRate) * 100) / 100
                        })),
                        totalQuantity: (s.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0),
                        totalAmount: Number(s.totalAmount) || 0,
                        totalAmountUsd: Math.round(((Number(s.totalAmount) || 0) / sRate) * 100) / 100,
                        reason: "Chek qaytarish (Vozvrat)"
                    });
                    existingRetSaleIds.add(s.id);
                    returnsTouched = true;
                }
            });
            if (returnsTouched) this._set(STORAGE_KEYS.RETURNS, returns);

            // 2. Mijozlarning avvalgi debtPayments yozuvlarini bozor_debt_payments ga ko'chirish
            const payments = this.getDebtPayments();
            const existingPayIds = new Set(payments.map(p => p.id));
            let paysTouched = false;
            this.getCustomers().forEach(c => {
                (Array.isArray(c.debtPayments) ? c.debtPayments : []).forEach(p => {
                    if (p && p.id && !existingPayIds.has(p.id)) {
                        payments.push({
                            ...p,
                            customerId: c.id,
                            customerName: c.name || 'Mijoz',
                            customerPhone: c.phone || '',
                            currency: p.currency || 'UZS',
                            amountUsd: p.amountUsd ?? Math.round(((Number(p.amount) || 0) / rate) * 100) / 100,
                            paymentMethod: p.paymentMethod || 'cash'
                        });
                        existingPayIds.add(p.id);
                        paysTouched = true;
                    }
                });
            });
            if (paysTouched) {
                payments.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
                this._set(STORAGE_KEYS.DEBT_PAYMENTS, payments);
            }

            // 3. Mijozlarning mavjud debt balansini cheklar va qo'lda qarzlar bilan moslashtirish
            const debts = this.getDebts();
            let debtsTouched = false;
            let salesTouched = false;
            this.getCustomers().forEach(c => {
                const storedDebt = Math.max(0, Number(c.debt) || 0);
                const custOpenSales = sales.filter(s =>
                    s && s.status !== 'refunded' && s.paymentMethod === 'debt' && !s.isDebtPaid &&
                    (s.customerId === c.id || (!s.customerId && c.phone && s.customerPhone === c.phone))
                );
                const custOpenManual = debts.filter(d => d && d.status !== 'paid' && d.customerId === c.id);

                const openSalesSum = custOpenSales.reduce((sum, s) => sum + Math.max(0, (Number(s.debtTotal ?? s.totalAmount) || 0) - (Number(s.debtPaid) || 0)), 0);
                const openManualSum = custOpenManual.reduce((sum, d) => sum + Math.max(0, (Number(d.amount) || 0) - (Number(d.paidAmount) || 0)), 0);
                const trackedSum = openSalesSum + openManualSum;

                if (storedDebt > trackedSum) {
                    const diff = Math.round(storedDebt - trackedSum);
                    debts.push({
                        id: this._generateId('DEBT'),
                        customerId: c.id,
                        customerName: c.name,
                        customerPhone: c.phone || '',
                        currency: 'UZS',
                        exchangeRate: rate,
                        amount: diff,
                        amountUsd: Math.round((diff / rate) * 100) / 100,
                        paidAmount: 0,
                        paidAmountUsd: 0,
                        status: 'open',
                        date: c.lastPurchase || c.createdAt || new Date().toISOString(),
                        note: "Avvalgi qarz qoldig'i",
                        legacyBalance: true,
                        createdAt: new Date().toISOString()
                    });
                    debtsTouched = true;
                } else if (storedDebt < openSalesSum && openSalesSum > 0) {
                    // Avval qisman to'lov bo'lgan bo'lsa, eng eski cheklarga taqsimlaymiz
                    let paidCredit = openSalesSum - storedDebt;
                    const sortedOldest = [...custOpenSales].sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
                    sortedOldest.forEach(s => {
                        if (paidCredit <= 0) return;
                        const dTotal = Number(s.debtTotal ?? s.totalAmount) || 0;
                        const already = Number(s.debtPaid) || 0;
                        const rem = Math.max(0, dTotal - already);
                        const apply = Math.min(rem, paidCredit);
                        if (apply > 0) {
                            s.debtTotal = dTotal;
                            s.debtPaid = already + apply;
                            s.debtPaidUsd = Math.round((s.debtPaid / rate) * 100) / 100;
                            if (s.debtPaid >= dTotal) s.isDebtPaid = true;
                            paidCredit -= apply;
                            salesTouched = true;
                        }
                    });
                }
            });
            if (debtsTouched) this._set(STORAGE_KEYS.DEBTS, debts);
            if (salesTouched) this._set(STORAGE_KEYS.SALES, sales);

            this._setRaw(STORAGE_KEYS.MIGRATION_V2, '1');
        } catch (err) {
            console.warn("migrateV2 ogohlantirish:", err);
        }
    }

    // ==========================================
    // BARCHA MA'LUMOTLARNI EKSPORT / IMPORT
    // ==========================================
    exportAllData() {
        return {
            version: '2.0',
            exportedAt: new Date().toISOString(),
            receiptCounter: this.getReceiptCounter(),
            settings: this.getSettings(),
            products: this.getProducts(),
            sales: this.getSales(),
            customers: this.getCustomers(),
            suppliers: this.getSuppliers(),
            expenses: this.getExpenses(),
            debts: this.getDebts(),
            debtPayments: this.getDebtPayments(),
            returns: this.getReturns()
        };
    }

    importAllData(importedData) {
        if (!importedData || typeof importedData !== 'object') {
            throw new Error("Noto'g'ri fayl formati!");
        }

        if (importedData.settings) this._set(STORAGE_KEYS.SETTINGS, importedData.settings);
        if (Array.isArray(importedData.products)) this._set(STORAGE_KEYS.PRODUCTS, importedData.products);
        if (Array.isArray(importedData.sales)) this._set(STORAGE_KEYS.SALES, importedData.sales);
        if (Array.isArray(importedData.customers)) this._set(STORAGE_KEYS.CUSTOMERS, importedData.customers);
        if (Array.isArray(importedData.suppliers)) this._set(STORAGE_KEYS.SUPPLIERS, importedData.suppliers);
        if (Array.isArray(importedData.expenses)) this._set(STORAGE_KEYS.EXPENSES, importedData.expenses);
        if (Array.isArray(importedData.debts)) this._set(STORAGE_KEYS.DEBTS, importedData.debts);
        if (Array.isArray(importedData.debtPayments)) this._set(STORAGE_KEYS.DEBT_PAYMENTS, importedData.debtPayments);
        if (Array.isArray(importedData.returns)) this._set(STORAGE_KEYS.RETURNS, importedData.returns);
        
        if (importedData.receiptCounter) {
            const count = parseInt(importedData.receiptCounter, 10);
            if (!isNaN(count)) {
                const current = this.getReceiptCounter();
                const target = Math.max(current, count);
                this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(target));
                if (window.AndroidBridge && typeof window.AndroidBridge.setReceiptCounter === 'function') {
                    try { window.AndroidBridge.setReceiptCounter(target); } catch (e) {}
                }
            }
        }
        
        localStorage.removeItem(STORAGE_KEYS.MIGRATION_V2);
        this.migrateExistingSales();
        this.migrateV2();
        return true;
    }

    // Butun bazani tozalash
    clearAllData() {
        localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
        localStorage.removeItem(STORAGE_KEYS.SALES);
        localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
        localStorage.removeItem(STORAGE_KEYS.SUPPLIERS);
        localStorage.removeItem(STORAGE_KEYS.EXPENSES);
        localStorage.removeItem(STORAGE_KEYS.SETTINGS);
        localStorage.removeItem(STORAGE_KEYS.DEBTS);
        localStorage.removeItem(STORAGE_KEYS.DEBT_PAYMENTS);
        localStorage.removeItem(STORAGE_KEYS.RETURNS);
        localStorage.removeItem(STORAGE_KEYS.RECEIPT_COUNTER);
        localStorage.removeItem(STORAGE_KEYS.INITIALIZED);
        localStorage.removeItem(STORAGE_KEYS.MIGRATION_V2);
        this.resetToSeedData();
    }
}

// Global Store ob'ektini yaratish
window.Store = new StoreManager();
// ==========================================
// REAL-TIME CROSS-TAB SYNC (ANT public site)
// ==========================================
if (typeof window !== 'undefined') {
    StoreManager.prototype.listeners = [];
    StoreManager.prototype.subscribe = function(callback) {
        if (typeof callback === 'function') {
            this.listeners.push(callback);
        }
    };
    StoreManager.prototype.notify = function() {
        this.listeners.forEach(cb => cb());
    };

    // Override _set to trigger notify on same-tab changes
    const originalSet = StoreManager.prototype._set;
    StoreManager.prototype._set = function(key, data) {
        const result = originalSet.call(this, key, data);
        if (key === STORAGE_KEYS.PRODUCTS) {
            this.notify();
        }
        return result;
    };

    // Listen to changes from other tabs (admin <-> public)
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEYS.PRODUCTS) {
            if (window.Store) window.Store.notify();
        }
    });
}
