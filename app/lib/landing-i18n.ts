/* Landing-page translations — hand-authored marketing copy, not machine
 * output, so each language reads native. Pure data: client-safe.
 *
 * The toggle persists per browser (emLang) and first-visit defaults to the
 * browser language. English is the source of truth: any key missing from a
 * language falls back to EN at the component level. */

export type LangKey = "en" | "es" | "fr" | "de" | "zh" | "ur";

export const LANG_LABELS: Record<LangKey, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  zh: "中文",
  ur: "اردو",
};

export interface LandingCopy {
  nav: { login: string; start: string };
  hero: { eyebrow: string; h1a: string; h1b: string; sub: string; cta: string; note: string };
  /** The two-paths row under the hero — Create (studio) vs Market (autopilot).
   *  Optional so an untranslated language pack falls back to English. */
  paths?: { eyebrow: string; create: { h: string; p: string; cta: string }; market: { h: string; p: string; cta: string } };
  stats: { types: string; channels: string; start: string; tap?: string; free?: string };
  features: { icon: string; title: string; body: string }[];
  show: { eyebrow: string; h2: string; sub: string; cards: { label: string; sub: string }[] };
  price: {
    eyebrow: string; h2: string; sub: string; ribbon: string; perMo: string;
    yearAlt: string; // "{Y}" replaced with the annual price
    tokensMo: string; // "{N}" replaced with the monthly token count
    cta: string; note: string;
    tiers: Record<"STARTER" | "STUDIO" | "ANTHEM", string[]>;
    /** The ribbon on the highlighted STORE plan (Studio). "Most popular" is Creator's alone — two of them
     *  on one page said nothing. Optional → EN fallback. */
    storeRibbon?: string;
  };
  faq: { eyebrow: string; h2: string; items: { q: string; a: string }[] };
  compare: { eyebrow: string; h2a: string; h2b: string; sub: string; themH: string; usH: string; them: string[]; us: string[] };
  band: { h2: string; p: string; cta: string };
  footer: { copy: string };
  /** The ▶ caption under the hero video. Optional → EN fallback. */
  heroTag?: string;
  /** The hero clip is voiced but plays muted; this is the tap that turns its sound on (`on` is what the
   *  button says while it is silent) and off again. Optional → EN fallback. */
  heroSound?: { on: string; off: string };
  /** Footer nav link labels (destinations are routes, not translated). Optional → EN fallback. */
  footerNav?: { pricing: string; privacy: string; terms: string; contact: string; affiliates: string };
  /** The anonymous Helpurr chat — the no-signup front door. Proper nouns
   *  (Helpurr, EasyMode) stay as-is. Optional → EN fallback. */
  chat?: {
    eyebrow: string; h2: string; sub: string;
    greeting: string; chips: string[];
    placeholder: string; capFirst: string; capMore: string;
    foot: string; footLink: string; error: string; retry: string;
  };
  /** The AI trust strip — provider names themselves are proper nouns and
   *  never translated; only the framing copy is. Optional so older language
   *  packs fall back to English until translated. */
  powered?: { eyebrow: string; note: string };
  autopost?: { eyebrow: string; note: string; points: string[] };
  /** The standalone Creator plan callout in the pricing section — advertises
   *  the $6.99 "just create" flagship (video included). Optional → EN fallback.
   *  Price + token count come from plan-config, never hard-coded here. */
  /** The Free + Creator pair that now LEADS the pricing section (owner: lead with
   *  the cheap hook). Optional → EN fallback. Creator's price/tokens come from
   *  plan-config; only the copy lives here. */
  entry?: {
    h2: string; sub: string; storeHdr: string;
    /** `per` is the word after "$0" ("forever") — it was hard-coded English in every language. */
    free: { name: string; amt: string; per?: string; feats: string[]; cta: string };
    creator: { tagline: string; feats: string[]; cta: string };
  };
}

const EN: LandingCopy = {
  nav: { login: "Log in", start: "Start free" },
  hero: {
    eyebrow: "Create + market on easy mode",
    h1a: "Make anything. ",
    h1b: "Market everything.",
    sub: "A creative studio that turns any prompt into images, videos, short films, songs and faceless clips — plus a marketing autopilot that turns your store's products into ads and auto-posts them. Create just for you, or sell on autopilot.",
    cta: "Start free",
    note: "No card needed · no store required to create",
  },
  paths: {
    eyebrow: "Two sides, one login",
    create: { h: "Create", p: "Turn a prompt into images, videos, short films, songs and faceless social clips. No store needed.", cta: "Start creating" },
    market: { h: "Social Marketing", p: "Turn your store's products into ads, campaigns and auto-posts that sell.", cta: "Market my store" },
  },
  stats: { types: "ways to create", channels: "auto-post to TikTok, IG & FB", start: "to start · no store needed", tap: "1-tap", free: "Free" },
  features: [
    { icon: "palette", title: "Create anything from a prompt", body: "Type an idea — get a finished image in any art style, a short video, or an original song. No store, no camera, no brief." },
    { icon: "wand", title: "Edit your own photos", body: "Upload a photo and restyle it, cartoonize it, swap the background or upscale it — just describe the change." },
    { icon: "video", title: "UGC videos that sell", body: "AI presenters hold your product and talk it up — vertical-formatted for TikTok, Reels & Shorts." },
    { icon: "cartoon", title: "Viral-style cartoon ads", body: "Your product in the formats the internet already shares — dream anime, boxed action figure, paper craft, claymation — or an Anthem your avatar sings on camera." },
    { icon: "seo", title: "SEO articles on autopilot", body: "Buyer-intent articles written for you as ready-to-paste HTML, pulling in free Google traffic month after month." },
    { icon: "post", title: "Auto-posted for you", body: "Every drop goes out to TikTok, Instagram & Facebook on a schedule — captions and hashtags written to travel." },
    { icon: "auto", title: "One-tap autopilot", body: "Pick a goal. EasyMode builds a full month of content, launches it, and scales what works." },
    { icon: "cinema", title: "Cinematic Commercials", body: "A multi-scene story ad with a voice-over and a packshot finale — big-budget TV energy, built from one product photo." },
    { icon: "shield", title: "Checked against your product", body: "Ads are checked against your real product photo, looking for wrong artwork, wrong text or the wrong size." },
    { icon: "bolt", title: "Click tracking + Boost", body: "Every post carries a tracked link — see which piece earns clicks, then boost the winner in two taps." },
  ],
  show: {
    eyebrow: "Straight from the studio",
    h2: "This is actual EasyMode output.",
    sub: "Not mockups — real output from the same pipelines behind your creations and your ads.",
    cards: [
      { label: "Avatar AI", sub: "A presenter sells it to camera" },
      { label: "Cartoon Avatar", sub: "8 viral styles, your presenter" },
      { label: "Anthem", sub: "Your avatar sings the ad" },
      { label: "Image ads", sub: "Famous formats, your product" },
      { label: "Product Highlight", sub: "Cinematic motion, no presenter" },
      { label: "Viral Post", sub: "A post-style ad, made for the feed" },
    ],
  },
  price: {
    eyebrow: "Pricing",
    h2: "Three plans. Each unlocks more firepower.",
    sub: "Your plan unlocks the generators; monthly tokens meter how much you make. Top up any time.",
    ribbon: "Most popular",
    perMo: "/mo",
    yearAlt: "or ${Y}/yr — 2 months free",
    tokensMo: "{N} tokens / month",
    cta: "Start free →",
    note: "Your first paid plan starts with a 7-day free trial (card required). Cancel anytime — everything you generated stays yours.",
    storeRibbon: "Best for stores",
    tiers: {
      STARTER: [
        "AI image ads built on famous ad formats",
        "SEO articles, written for you and ready to paste",
        "Captions + hashtags, auto-posted to TikTok, IG & Facebook",
        "AI product listings & ad copy",
      ],
      STUDIO: [
        "Everything in Starter — plus EVERY video generator",
        "Avatar AI & Product Highlight — presenter or cinematic",
        "Anthem + all 8 Cartoon Avatar styles included",
        "Campaign Autopilot — a month of content, launched for you",
      ],
      ANTHEM: [
        "Every generator, nearly 2× the tokens (1,600/mo)",
        "Best price per generation — built for daily posting",
        "The biggest Campaign Autopilot mixes (Go Viral scale)",
        "Campaign discount on token costs",
      ],
    },
  },
  faq: {
    eyebrow: "Questions",
    h2: "The stuff people ask.",
    items: [
      { q: "How do tokens work?", a: "Your plan unlocks WHICH generators you can use (Starter: images & articles; Studio & Legend: every generator, video through Anthem). Tokens meter HOW MUCH you generate — every plan refills monthly, and you can top up any time. Tokens never unlock a generator your plan doesn't include." },
      { q: "What does the free trial include?", a: "Your first paid plan starts with 7 free days (card required). On Starter, Studio or Legend every generator is unlocked — real videos, cartoon styles, even your Anthem — on your plan's token allowance, up to 400. Cancel before day 7 and you pay nothing." },
      { q: "What happens if I downgrade?", a: "Everything you've kept or posted stays in your archive. Only NEW generation is gated by your current plan." },
      { q: "Is the content labeled as AI?", a: "Yes — every post EasyMode publishes carries the #EasyModeAi tag, to help keep your store on the right side of AI-disclosure norms and FTC guidance." },
    ],
  },
  compare: {
    eyebrow: "Coming from another tool?",
    h2a: "Still figuring out ",
    h2b: "Zeely or Arcads?",
    sub: "If you've tried the others, here's why merchants switch to EasyMode.",
    themH: "The usual way",
    usH: "EasyMode",
    them: [
      "A different app for videos, articles, images and posting",
      "You still schedule and post every piece by hand",
      "Per-video pricing that punishes you for growing",
      "Generic AI that doesn't know your catalog",
    ],
    us: [
      "Videos, articles, images & landing pages in one app",
      "Auto-posts to TikTok, Instagram & Facebook on a schedule",
      "One simple token wallet — spend it on anything",
      "Every piece built from your real products",
    ],
  },
  band: {
    h2: "Built for creators and founders alike.",
    p: "Make just for yourself, or sell on autopilot — set up in a couple of minutes and wake up to finished work.",
    cta: "Get EasyMode",
  },
  footer: { copy: "Create anything. Market everything. On easy mode." },
  heroTag: "▶ Real output — generated & voiced by EasyMode",
  heroSound: { on: "Tap for sound", off: "Sound on · tap to mute" },
  footerNav: { pricing: "Pricing", privacy: "Privacy", terms: "Terms", contact: "Contact", affiliates: "Affiliates" },
  chat: {
    eyebrow: "Meet Helpurr",
    h2: "Chat free. No signup.",
    sub: "Your AI creative buddy — ask anything, brainstorm, plan a post. When you want to actually make it, a free account takes two seconds.",
    greeting: "Hey — I’m Helpurr. 🐾 What are you working on? Ask me anything, or tell me what you’d love to make.",
    chips: ["Give me a TikTok idea for my product", "Write me a punchy ad caption", "What should I post this week?"],
    placeholder: "Message Helpurr…",
    capFirst: "Create a free account to keep chatting — no card needed.",
    capMore: "Loving it? Create a free account to keep chatting, save this & start making — no card needed.",
    foot: "Free preview · {link} to save chats, start new ones & make images",
    footLink: "Sign up",
    error: "Helpurr hit a snag — mind trying again?",
    retry: "Retry",
  },
  powered: { eyebrow: "Powered by frontier AI", note: "Claude, Nano Banana, Seedream, Kling and MiniMax, wired into one pipeline and pointed at your catalog. Ads are built, checked against your real product photo, then approved by you before they ship." },
  autopost: { eyebrow: "Made here. Posted everywhere.", note: "Link your socials once and every approved piece can publish itself — AI caption, per-platform hashtags, and the AI-disclosure tag Meta now requires, handled automatically.", points: ["Big-studio output at a budget price", "An AI-disclosure tag on every caption"] },
  entry: {
    h2: "Start free. Make more for $6.99.",
    sub: "Chat with Helpurr and make a couple of things a day, free — no card. Make more on Creator, or add store marketing anytime.",
    storeHdr: "Selling a store? Add marketing.",
    free: { name: "Free", amt: "$0", per: "forever", feats: ["Chat with Helpurr, free", "2 free makes a day", "AI images or photo edits", "No card, no catch"], cta: "Start free" },
    creator: { tagline: "{N} tokens to spend every month.", feats: ["AI images & photo edits", "AI videos, faceless clips & cartoons", "AI music from a prompt", "Top up with token packs anytime"], cta: "Start creating" },
  },
};

const ES: LandingCopy = {
  nav: { login: "Iniciar sesión", start: "Empieza gratis" },
  hero: {
    eyebrow: "Crea y promociona en modo fácil",
    h1a: "Crea lo que sea. ",
    h1b: "Promociónalo todo.",
    sub: "Un estudio creativo que convierte cualquier idea en imágenes, videos, cortometrajes, canciones y clips sin rostro — y un piloto automático de marketing que convierte los productos de tu tienda en anuncios y los publica por ti. Crea para ti, o vende en automático.",
    cta: "Empieza gratis",
    note: "Sin tarjeta · no necesitas tienda para crear",
  },
  paths: {
    eyebrow: "Dos caras, una cuenta",
    create: { h: "Crea", p: "Convierte una idea en imágenes, videos, cortometrajes, canciones y clips para redes. Sin tienda.", cta: "Empieza a crear" },
    market: { h: "Promociona", p: "Convierte los productos de tu tienda en anuncios, campañas y publicaciones automáticas.", cta: "Promociona mi tienda" },
  },
  stats: { types: "formas de crear", channels: "autopublicación en TikTok, IG y FB", start: "para empezar · sin tienda", tap: "1 toque", free: "Gratis" },
  features: [
    { icon: "palette", title: "Crea lo que sea desde un texto", body: "Escribe una idea — recibe una imagen en cualquier estilo, un video corto o una canción original. Sin tienda, sin cámara." },
    { icon: "wand", title: "Edita tus propias fotos", body: "Sube una foto y cámbiale el estilo, conviértela en dibujo, cambia el fondo o mejórala — solo describe el cambio." },
    { icon: "video", title: "Videos UGC que venden", body: "Presentadores de IA sostienen tu producto y lo presentan — en formato vertical para TikTok, Reels y Shorts." },
    { icon: "cartoon", title: "Anuncios cartoon virales", body: "Tu producto en los formatos que internet ya comparte — anime, figura de colección, papel recortado, claymation — o un Anthem que tu avatar canta a cámara." },
    { icon: "seo", title: "Artículos SEO en piloto automático", body: "Artículos con intención de compra, escritos para ti en HTML listo para pegar, atrayendo tráfico gratuito de Google mes tras mes." },
    { icon: "post", title: "Lo publicamos por ti", body: "Cada pieza sale a TikTok, Instagram y Facebook según un calendario — con textos y hashtags pensados para viajar." },
    { icon: "auto", title: "Piloto automático en un toque", body: "Elige un objetivo. EasyMode crea un mes entero de contenido, lo lanza y escala lo que funciona." },
    { icon: "cinema", title: "Anuncios cinematográficos", body: "Un anuncio de varias escenas, con voz en off y un plano final del producto — energía de televisión, creado a partir de una sola foto." },
    { icon: "shield", title: "Revisado contra tu producto", body: "Los anuncios se contrastan con la foto real de tu producto, buscando arte, texto o tamaño equivocados." },
    { icon: "bolt", title: "Seguimiento de clics + Boost", body: "Cada publicación lleva un enlace medido — mira qué pieza gana clics y potencia la ganadora en dos toques." },
  ],
  show: {
    eyebrow: "Directo del estudio",
    h2: "Esto es producción real de EasyMode.",
    sub: "No son maquetas — salida real de los mismos procesos detrás de tus creaciones y tus anuncios.",
    cards: [
      { label: "Avatar AI", sub: "Un presentador lo vende a cámara" },
      { label: "Avatar Cartoon", sub: "8 estilos virales, tu presentador" },
      { label: "Anthem", sub: "Tu avatar canta el anuncio" },
      { label: "Anuncios de imagen", sub: "Formatos famosos, tu producto" },
      { label: "Product Highlight", sub: "Movimiento de cine, sin presentador" },
      { label: "Post viral", sub: "Un anuncio con formato de post, para el feed" },
    ],
  },
  price: {
    eyebrow: "Precios",
    h2: "Tres planes. Cada uno desbloquea más potencia.",
    sub: "Tu plan desbloquea los generadores; los tokens mensuales miden cuánto creas. Recarga cuando quieras.",
    ribbon: "El más popular",
    perMo: "/mes",
    yearAlt: "o ${Y}/año — 2 meses gratis",
    tokensMo: "{N} tokens / mes",
    cta: "Empieza gratis →",
    note: "Tu primer plan de pago empieza con 7 días de prueba gratis (se pide tarjeta). Cancela cuando quieras — todo lo que generaste es tuyo.",
    storeRibbon: "Ideal para tiendas",
    tiers: {
      STARTER: [
        "Anuncios de imagen con IA basados en formatos famosos",
        "Artículos SEO, escritos para ti y listos para pegar",
        "Textos + hashtags, publicados en TikTok, IG y Facebook",
        "Fichas de producto y textos de anuncio con IA",
      ],
      STUDIO: [
        "Todo lo de Starter — más TODOS los generadores de video",
        "Avatar AI y Product Highlight — presentador o cinematográfico",
        "Anthem + los 8 estilos de Avatar Cartoon incluidos",
        "Campaign Autopilot — un mes de contenido, lanzado por nosotros",
      ],
      ANTHEM: [
        "Todos los generadores, casi el doble de tokens (1.600/mes)",
        "El mejor precio por generación — para publicar a diario",
        "Las campañas más grandes del Autopilot (escala Go Viral)",
        "Descuento de campaña en el costo en tokens",
      ],
    },
  },
  faq: {
    eyebrow: "Preguntas",
    h2: "Lo que todos preguntan.",
    items: [
      { q: "¿Cómo funcionan los tokens?", a: "Tu plan desbloquea QUÉ generadores puedes usar (Starter: imágenes y artículos; Studio y Legend: todos los generadores). Los tokens miden CUÁNTO generas — cada plan se recarga mensualmente y puedes comprar más cuando quieras. Los tokens nunca desbloquean un generador que tu plan no incluye." },
      { q: "¿Qué incluye la prueba gratis?", a: "Tu primer plan de pago empieza con 7 días gratis (se pide tarjeta). En Starter, Studio o Legend todos los generadores están desbloqueados — videos reales, estilos cartoon e incluso tu Anthem — con la asignación de tokens de tu plan, hasta 400. Cancela antes del día 7 y no pagas nada." },
      { q: "¿Qué pasa si bajo de plan?", a: "Todo lo que guardaste o publicaste queda en tu archivo. Solo la NUEVA generación depende de tu plan actual." },
      { q: "¿El contenido se marca como IA?", a: "Sí — cada publicación de EasyMode lleva la etiqueta #EasyModeAi, para ayudar a mantener tu tienda en regla con las normas de divulgación de IA." },
    ],
  },
  compare: {
    eyebrow: "¿Vienes de otra herramienta?",
    h2a: "¿Todavía peleando con ",
    h2b: "Zeely o Arcads?",
    sub: "Si probaste las otras, esto es por lo que los comerciantes se cambian a EasyMode.",
    themH: "Lo de siempre",
    usH: "EasyMode",
    them: [
      "Una app distinta para videos, artículos, imágenes y publicación",
      "Sigues programando y publicando cada pieza a mano",
      "Precio por video que te castiga por crecer",
      "IA genérica que no conoce tu catálogo",
    ],
    us: [
      "Videos, artículos, imágenes y landing pages en una sola app",
      "Publicación automática en TikTok, Instagram y Facebook según calendario",
      "Una sola cartera de tokens — gástala en lo que quieras",
      "Cada pieza creada a partir de tus productos reales",
    ],
  },
  band: {
    h2: "Hecho para fundadores sin equipo de marketing.",
    p: "Configúralo en un par de minutos. Despierta con contenido terminado, publicado y funcionando.",
    cta: "Consigue EasyMode",
  },
  footer: { copy: "Crea lo que sea. Vende de todo. En modo fácil." },
  heroTag: "▶ Producción real — generada y narrada por EasyMode",
  heroSound: { on: "Toca para oír", off: "Con sonido · toca para silenciar" },
  footerNav: { pricing: "Precios", privacy: "Privacidad", terms: "Términos", contact: "Contacto", affiliates: "Afiliados" },
  chat: {
    eyebrow: "Conoce a Helpurr",
    h2: "Chatea gratis. Sin registro.",
    sub: "Tu compañero creativo con IA — pregunta lo que sea, haz lluvia de ideas, planea una publicación. Cuando quieras crearlo de verdad, una cuenta gratis toma dos segundos.",
    greeting: "Hola — soy Helpurr. 🐾 ¿En qué estás trabajando? Pregúntame lo que sea, o dime qué te encantaría crear.",
    chips: ["Dame una idea de TikTok para mi producto", "Escríbeme un texto de anuncio con gancho", "¿Qué debería publicar esta semana?"],
    placeholder: "Escríbele a Helpurr…",
    capFirst: "Crea una cuenta gratis para seguir chateando — sin tarjeta.",
    capMore: "¿Te gusta? Crea una cuenta gratis para seguir chateando, guardar esto y empezar a crear — sin tarjeta.",
    foot: "Vista previa gratis · {link} para guardar chats, empezar nuevos y crear imágenes",
    footLink: "Regístrate",
    error: "Helpurr tuvo un problemita — ¿lo intentas de nuevo?",
    retry: "Reintentar",
  },
  entry: {
    h2: "Empieza gratis. Crea más por $6.99.",
    sub: "Chatea con Helpurr y crea un par de cosas al día, gratis — sin tarjeta. Crea más con Creator, o añade marketing para tu tienda cuando quieras.",
    storeHdr: "¿Vendes en una tienda? Súmale marketing.",
    free: { name: "Free", amt: "$0", per: "para siempre", feats: ["Chatea con Helpurr, gratis", "2 creaciones gratis al día", "Imágenes con AI o retoques de fotos", "Sin tarjeta, sin truco"], cta: "Empieza gratis" },
    creator: { tagline: "{N} tokens para gastar cada mes.", feats: ["Imágenes con AI y retoques de fotos", "Videos con AI, clips sin rostro y dibujos", "Música con AI desde una idea", "Recarga con packs de tokens cuando quieras"], cta: "Empieza a crear" },
  },
  powered: { eyebrow: "Impulsado por IA de frontera", note: "Claude, Nano Banana, Seedream, Kling y MiniMax, conectados en un solo flujo y apuntando a tu catálogo. Los anuncios se crean, se verifican contra la foto real de tu producto y los apruebas tú antes de publicarse." },
  autopost: { eyebrow: "Creado aquí. Publicado en todas partes.", note: "Conecta tus redes una vez y cada pieza aprobada puede publicarse sola: texto con IA, hashtags por plataforma y la etiqueta de divulgación de IA que Meta exige.", points: ["Calidad de gran estudio a precio económico", "Etiqueta de divulgación de IA en cada texto"] },
};

const FR: LandingCopy = {
  nav: { login: "Connexion", start: "Accès gratuit" },
  hero: {
    eyebrow: "Créer et vendre en mode facile",
    h1a: "Créez tout. ",
    h1b: "Vendez partout.",
    sub: "Un studio créatif qui transforme une simple idée en images, vidéos, courts-métrages, chansons et clips sans visage — et un pilote automatique marketing qui transforme les produits de votre boutique en publicités et les publie pour vous. Créez pour vous, ou vendez en automatique.",
    cta: "Commencer gratuitement",
    note: "Sans carte bancaire · aucune boutique requise pour créer",
  },
  paths: {
    eyebrow: "Deux faces, un seul compte",
    create: { h: "Créer", p: "Transformez une idée en images, vidéos, courts-métrages, chansons et clips pour les réseaux. Sans boutique.", cta: "Commencer à créer" },
    market: { h: "Vendre", p: "Transformez les produits de votre boutique en publicités, campagnes et posts automatiques.", cta: "Promouvoir ma boutique" },
  },
  stats: { types: "façons de créer", channels: "publication auto sur TikTok, IG & FB", start: "pour commencer · sans boutique", tap: "1 clic", free: "Gratuit" },
  features: [
    { icon: "palette", title: "Créez tout à partir d'un texte", body: "Décrivez une idée — obtenez une image dans n'importe quel style, une courte vidéo ou une chanson originale. Sans boutique, sans caméra." },
    { icon: "wand", title: "Retouchez vos propres photos", body: "Importez une photo et changez son style, dessinez-la, remplacez l'arrière-plan ou améliorez-la — décrivez simplement le changement." },
    { icon: "video", title: "Des vidéos UGC qui vendent", body: "Des présentateurs IA tiennent votre produit et en parlent — au format vertical pour TikTok, Reels et Shorts." },
    { icon: "cartoon", title: "Pubs cartoon virales", body: "Votre produit dans les formats que l'internet partage déjà — anime, figurine en boîte, papier découpé, claymation — ou un Anthem que votre avatar chante face caméra." },
    { icon: "seo", title: "Articles SEO en pilote auto", body: "Des articles à intention d'achat, rédigés pour vous en HTML prêt à coller, qui attirent du trafic Google gratuit mois après mois." },
    { icon: "post", title: "Publication automatique", body: "Chaque création part sur TikTok, Instagram et Facebook selon un calendrier — légendes et hashtags pensés pour voyager." },
    { icon: "auto", title: "Pilote auto en un geste", body: "Choisissez un objectif. EasyMode crée un mois entier de contenu, le lance et amplifie ce qui marche." },
    { icon: "cinema", title: "Publicités cinématographiques", body: "Une publicité en plusieurs scènes, avec voix off et plan produit final — une énergie de télévision, créée à partir d'une seule photo." },
    { icon: "shield", title: "Vérifié face à votre produit", body: "Les publicités sont vérifiées face à la vraie photo de votre produit, à la recherche d'un visuel, d'un texte ou d'une taille erronés." },
    { icon: "bolt", title: "Suivi des clics + Boost", body: "Chaque publication porte un lien tracké — voyez ce qui génère des clics, puis boostez le gagnant en deux gestes." },
  ],
  show: {
    eyebrow: "Tout droit sorti du studio",
    h2: "Voici de vraies créations EasyMode.",
    sub: "Pas des maquettes — du vrai rendu, par les mêmes pipelines derrière vos créations et vos publicités.",
    cards: [
      { label: "Avatar AI", sub: "Un présentateur vend face caméra" },
      { label: "Avatar Cartoon", sub: "8 styles viraux, votre présentateur" },
      { label: "Anthem", sub: "Votre avatar chante la pub" },
      { label: "Visuels publicitaires", sub: "Formats célèbres, votre produit" },
      { label: "Product Highlight", sub: "Mouvement cinéma, sans présentateur" },
      { label: "Post viral", sub: "Une pub au format post, pensée pour le fil" },
    ],
  },
  price: {
    eyebrow: "Tarifs",
    h2: "Trois formules. Chacune débloque plus de puissance.",
    sub: "Votre formule débloque les générateurs ; les tokens mensuels mesurent votre volume. Rechargez à tout moment.",
    ribbon: "Le plus populaire",
    perMo: "/mois",
    yearAlt: "ou {Y} $/an — 2 mois offerts",
    tokensMo: "{N} tokens / mois",
    cta: "Essai gratuit →",
    note: "Votre première formule payante commence par 7 jours d'essai gratuit (carte requise). Annulez à tout moment — tout ce que vous avez généré reste à vous.",
    storeRibbon: "Idéal pour les boutiques",
    tiers: {
      STARTER: [
        "Visuels publicitaires IA inspirés des formats célèbres",
        "Articles SEO, rédigés pour vous et prêts à coller",
        "Légendes + hashtags, auto-publiés sur TikTok, IG et Facebook",
        "Fiches produit et textes publicitaires IA",
      ],
      STUDIO: [
        "Tout Starter — plus TOUS les générateurs vidéo",
        "Avatar AI et Product Highlight — présentateur ou cinématique",
        "Anthem + les 8 styles d'Avatar Cartoon inclus",
        "Campaign Autopilot — un mois de contenu, lancé pour vous",
      ],
      ANTHEM: [
        "Tous les générateurs, presque 2× plus de tokens (1 600/mois)",
        "Le meilleur prix par génération — pensé pour publier chaque jour",
        "Les plus grandes campagnes de l'Autopilot (échelle Go Viral)",
        "Remise campagne sur le coût en tokens",
      ],
    },
  },
  faq: {
    eyebrow: "Questions",
    h2: "Ce qu'on nous demande.",
    items: [
      { q: "Comment fonctionnent les tokens ?", a: "Votre formule débloque QUELS générateurs vous pouvez utiliser (Starter : images et articles ; Studio et Legend : tous les générateurs). Les tokens mesurent COMBIEN vous générez — chaque formule se recharge tous les mois, et vous pouvez en acheter à tout moment. Les tokens ne débloquent jamais un générateur absent de votre formule." },
      { q: "Que comprend l'essai gratuit ?", a: "Votre première formule payante commence par 7 jours offerts (carte requise). Sur Starter, Studio ou Legend, tous les générateurs sont débloqués — vraies vidéos, styles cartoon et même votre Anthem — avec l'allocation de tokens de votre plan, jusqu'à 400. Annulez avant le 7e jour et vous ne payez rien." },
      { q: "Que se passe-t-il si je rétrograde ?", a: "Tout ce que vous avez gardé ou publié reste dans vos archives. Seule la NOUVELLE génération dépend de votre formule actuelle." },
      { q: "Le contenu est-il signalé comme IA ?", a: "Oui — chaque publication d'EasyMode porte le tag #EasyModeAi, pour aider votre boutique à rester en règle avec les normes de transparence sur l'IA." },
    ],
  },
  compare: {
    eyebrow: "Vous venez d'un autre outil ?",
    h2a: "Toujours aux prises avec ",
    h2b: "Zeely ou Arcads ?",
    sub: "Si vous avez essayé les autres, voici pourquoi les marchands passent à EasyMode.",
    themH: "La méthode habituelle",
    usH: "EasyMode",
    them: [
      "Une app différente pour vidéos, articles, images et publication",
      "Vous programmez et publiez encore chaque pièce à la main",
      "Un prix à la vidéo qui vous punit de grandir",
      "Une IA générique qui ne connaît pas votre catalogue",
    ],
    us: [
      "Vidéos, articles, images et landing pages dans une seule app",
      "Publication auto sur TikTok, Instagram et Facebook",
      "Un seul portefeuille de tokens — à dépenser librement",
      "Chaque pièce créée à partir de vos vrais produits",
    ],
  },
  band: {
    h2: "Conçu pour les fondateurs sans équipe marketing.",
    p: "Installez-le en deux minutes. Réveillez-vous avec du contenu fini, publié et qui travaille.",
    cta: "Adopter EasyMode",
  },
  footer: { copy: "Crée tout. Vends tout. En mode facile." },
  heroTag: "▶ Vrai rendu — généré et doublé par EasyMode",
  heroSound: { on: "Touchez pour le son", off: "Son activé · touchez pour couper" },
  footerNav: { pricing: "Tarifs", privacy: "Confidentialité", terms: "Conditions", contact: "Contact", affiliates: "Affiliés" },
  chat: {
    eyebrow: "Rencontrez Helpurr",
    h2: "Discutez gratuitement. Sans inscription.",
    sub: "Votre compagnon créatif IA — demandez n'importe quoi, brainstormez, planifiez un post. Quand vous voulez vraiment le créer, un compte gratuit prend deux secondes.",
    greeting: "Salut — je suis Helpurr. 🐾 Sur quoi travaillez-vous ? Demandez-moi n'importe quoi, ou dites-moi ce que vous aimeriez créer.",
    chips: ["Donne-moi une idée TikTok pour mon produit", "Écris-moi une légende d'annonce percutante", "Que devrais-je publier cette semaine ?"],
    placeholder: "Écrire à Helpurr…",
    capFirst: "Créez un compte gratuit pour continuer à discuter — sans carte.",
    capMore: "Ça vous plaît ? Créez un compte gratuit pour continuer à discuter, enregistrer ceci et commencer à créer — sans carte.",
    foot: "Aperçu gratuit · {link} pour enregistrer vos discussions, en démarrer de nouvelles et créer des images",
    footLink: "Inscrivez-vous",
    error: "Helpurr a eu un souci — on réessaie ?",
    retry: "Réessayer",
  },
  entry: {
    h2: "Commence gratuitement. Crée plus pour $6.99.",
    sub: "Discute avec Helpurr et crée deux-trois choses par jour, gratuitement — sans carte. Crée plus avec Creator, ou ajoute le marketing de ta boutique quand tu veux.",
    storeHdr: "Tu as une boutique ? Ajoute le marketing.",
    free: { name: "Free", amt: "$0", per: "pour toujours", feats: ["Discute avec Helpurr, gratuitement", "2 créations offertes par jour", "Images AI ou retouches photo", "Sans carte, sans piège"], cta: "Commencer gratuitement" },
    creator: { tagline: "{N} tokens à dépenser chaque mois.", feats: ["Images AI et retouches photo", "Vidéos AI, clips sans visage et dessins animés", "Musique AI à partir d'une idée", "Recharge avec des packs de tokens quand tu veux"], cta: "Commencer à créer" },
  },
  powered: { eyebrow: "Propulsé par une IA de pointe", note: "Claude, Nano Banana, Seedream, Kling et MiniMax, réunis en un seul pipeline branché sur votre catalogue. Les publicités sont créées, vérifiées face à la vraie photo de votre produit, puis validées par vous avant leur diffusion." },
  autopost: { eyebrow: "Créé ici. Publié partout.", note: "Connectez vos réseaux une fois : chaque création approuvée peut se publier seule — légende IA, hashtags par plateforme et mention de divulgation IA exigée par Meta.", points: ["Qualité grand studio à petit prix", "Une mention de divulgation IA sur chaque légende"] },
};

const DE: LandingCopy = {
  nav: { login: "Anmelden", start: "Kostenlos starten" },
  hero: {
    eyebrow: "Erstellen und vermarkten – ganz easy",
    h1a: "Erstelle alles. ",
    h1b: "Vermarkte alles.",
    sub: "Ein Kreativstudio, das aus einem Prompt Bilder, Videos, Kurzfilme, Songs und Faceless-Clips macht — plus ein Marketing-Autopilot, der die Produkte deines Shops in Anzeigen verwandelt und für dich postet. Erstelle für dich oder verkaufe automatisch.",
    cta: "Kostenlos starten",
    note: "Keine Karte nötig · kein Shop nötig zum Erstellen",
  },
  paths: {
    eyebrow: "Zwei Seiten, ein Login",
    create: { h: "Erstellen", p: "Mach aus einem Prompt Bilder, Videos, Kurzfilme, Songs und Social-Clips. Kein Shop nötig.", cta: "Loslegen" },
    market: { h: "Vermarkten", p: "Mach aus deinen Shop-Produkten Anzeigen, Kampagnen und Auto-Posts, die verkaufen.", cta: "Shop vermarkten" },
  },
  stats: { types: "Wege zum Erstellen", channels: "Auto-Posting auf TikTok, IG & FB", start: "zum Start · kein Shop nötig", tap: "1 Tipp", free: "Gratis" },
  features: [
    { icon: "palette", title: "Erstelle alles aus einem Prompt", body: "Beschreibe eine Idee — und erhalte ein Bild in jedem Stil, ein kurzes Video oder einen Song. Kein Shop, keine Kamera." },
    { icon: "wand", title: "Bearbeite eigene Fotos", body: "Lade ein Foto hoch und restyle es, mach einen Cartoon daraus, tausche den Hintergrund oder skaliere es hoch — beschreibe einfach die Änderung." },
    { icon: "video", title: "UGC-Videos, die verkaufen", body: "KI-Presenter halten dein Produkt in der Hand und stellen es vor — vertikal formatiert für TikTok, Reels & Shorts." },
    { icon: "cartoon", title: "Virale Cartoon-Ads", body: "Dein Produkt in den Formaten, die das Internet schon teilt — Anime, Sammelfigur, Papierbastelei, Knetanimation — oder ein Anthem, das dein Avatar vor der Kamera singt." },
    { icon: "seo", title: "SEO-Artikel auf Autopilot", body: "Kaufintention-Artikel, für dich als fertiges HTML zum Einfügen geschrieben — kostenloser Google-Traffic, Monat für Monat." },
    { icon: "post", title: "Automatisch gepostet", body: "Jeder Drop geht nach Zeitplan auf TikTok, Instagram & Facebook — mit Captions und Hashtags, die reisen." },
    { icon: "auto", title: "Autopilot mit einem Tipp", body: "Wähle ein Ziel. EasyMode baut einen ganzen Content-Monat, startet ihn und skaliert, was funktioniert." },
    { icon: "cinema", title: "Kinoreife Werbespots", body: "Ein Werbespot mit mehreren Szenen, Voice-over und Produkt-Finale — Fernseh-Energie, aus einem einzigen Produktfoto." },
    { icon: "shield", title: "Gegen dein Produkt geprüft", body: "Anzeigen werden gegen dein echtes Produktfoto geprüft — auf falsches Motiv, falschen Text oder falsche Größe." },
    { icon: "bolt", title: "Klick-Tracking + Boost", body: "Jeder Post trägt einen getrackten Link — sieh, was Klicks bringt, und booste den Gewinner mit zwei Taps." },
  ],
  show: {
    eyebrow: "Direkt aus dem Studio",
    h2: "Das ist echter EasyMode-Output.",
    sub: "Keine Mockups — echte Ergebnisse aus denselben Pipelines hinter deinen Kreationen und deinen Ads.",
    cards: [
      { label: "Avatar AI", sub: "Ein Presenter verkauft in die Kamera" },
      { label: "Cartoon Avatar", sub: "8 virale Styles, dein Presenter" },
      { label: "Anthem", sub: "Dein Avatar singt die Werbung" },
      { label: "Werbebilder", sub: "Berühmte Formate, dein Produkt" },
      { label: "Product Highlight", sub: "Kino-Bewegung, ohne Presenter" },
      { label: "Viraler Post", sub: "Eine Anzeige im Post-Format, für den Feed" },
    ],
  },
  price: {
    eyebrow: "Preise",
    h2: "Drei Pläne. Jeder schaltet mehr Feuerkraft frei.",
    sub: "Dein Plan schaltet die Generatoren frei; monatliche Tokens messen die Menge. Jederzeit aufladbar.",
    ribbon: "Am beliebtesten",
    perMo: "/Monat",
    yearAlt: "oder {Y} $/Jahr — 2 Monate geschenkt",
    tokensMo: "{N} Tokens / Monat",
    cta: "Kostenlos starten →",
    note: "Dein erster bezahlter Plan beginnt mit 7 Tagen Gratis-Test (Karte erforderlich). Jederzeit kündbar — alles, was du erzeugt hast, bleibt deins.",
    storeRibbon: "Ideal für Shops",
    tiers: {
      STARTER: [
        "KI-Werbebilder nach berühmten Ad-Formaten",
        "SEO-Artikel, für dich geschrieben & bereit zum Einfügen",
        "Captions + Hashtags, automatisch auf TikTok, IG & Facebook",
        "KI-Produkttexte & Anzeigentexte",
      ],
      STUDIO: [
        "Alles aus Starter — plus JEDER Video-Generator",
        "Avatar AI & Product Highlight — Presenter oder filmisch",
        "Anthem + alle 8 Cartoon-Avatar-Styles inklusive",
        "Campaign Autopilot — ein Content-Monat, für dich gestartet",
      ],
      ANTHEM: [
        "Jeder Generator, fast 2× so viele Tokens (1.600/Monat)",
        "Bester Preis pro Generierung — gemacht für tägliches Posten",
        "Die größten Autopilot-Kampagnen (Go-Viral-Maßstab)",
        "Kampagnen-Rabatt auf Token-Kosten",
      ],
    },
  },
  faq: {
    eyebrow: "Fragen",
    h2: "Was alle wissen wollen.",
    items: [
      { q: "Wie funktionieren Tokens?", a: "Dein Plan schaltet frei, WELCHE Generatoren du nutzen kannst (Starter: Bilder & Artikel; Studio & Legend: alle Generatoren). Tokens messen, WIE VIEL du erzeugst — jeder Plan lädt monatlich auf, und du kannst jederzeit nachkaufen. Tokens schalten nie einen Generator frei, den dein Plan nicht enthält." },
      { q: "Was ist im Gratis-Test enthalten?", a: "Dein erster bezahlter Plan beginnt mit 7 Gratis-Tagen (Karte erforderlich). Bei Starter, Studio oder Legend sind alle Generatoren freigeschaltet — echte Videos, Cartoon-Styles und sogar dein Anthem — mit dem Token-Guthaben deines Plans, bis zu 400. Kündige vor Tag 7 und zahlst nichts." },
      { q: "Was passiert beim Downgrade?", a: "Alles, was du behalten oder gepostet hast, bleibt in deinem Archiv. Nur NEUE Generierungen richten sich nach deinem aktuellen Plan." },
      { q: "Wird der Content als KI gekennzeichnet?", a: "Ja — jeder Post von EasyMode trägt den Tag #EasyModeAi und hilft deinem Shop so, KI-Kennzeichnungsnormen einzuhalten." },
    ],
  },
  compare: {
    eyebrow: "Du kommst von einem anderen Tool?",
    h2a: "Kämpfst du noch mit ",
    h2b: "Zeely oder Arcads?",
    sub: "Wer die anderen probiert hat — darum wechseln Händler zu EasyMode.",
    themH: "Der übliche Weg",
    usH: "EasyMode",
    them: [
      "Eine andere App für Videos, Artikel, Bilder und Posting",
      "Du planst und postest immer noch jedes Stück von Hand",
      "Preis pro Video, der Wachstum bestraft",
      "Generische KI, die deinen Katalog nicht kennt",
    ],
    us: [
      "Videos, Artikel, Bilder & Landing Pages in einer App",
      "Auto-Posting auf TikTok, Instagram & Facebook nach Zeitplan",
      "Eine einzige Token-Wallet — für alles einsetzbar",
      "Jedes Stück gebaut aus deinen echten Produkten",
    ],
  },
  band: {
    h2: "Gemacht für Gründer ohne Marketing-Team.",
    p: "In wenigen Minuten eingerichtet. Wach auf zu fertigem Content — gepostet und am Arbeiten.",
    cta: "EasyMode holen",
  },
  footer: { copy: "Erstelle alles. Vermarkte alles. Im Easy-Mode." },
  heroTag: "▶ Echter Output — von EasyMode erstellt & vertont",
  heroSound: { on: "Tippen für Ton", off: "Ton an · tippen zum Stummschalten" },
  footerNav: { pricing: "Preise", privacy: "Datenschutz", terms: "AGB", contact: "Kontakt", affiliates: "Partner" },
  chat: {
    eyebrow: "Lerne Helpurr kennen",
    h2: "Chatte gratis. Ohne Anmeldung.",
    sub: "Dein kreativer KI-Buddy — frag alles, sammle Ideen, plane einen Post. Wenn du es wirklich erstellen willst, dauert ein kostenloses Konto zwei Sekunden.",
    greeting: "Hey — ich bin Helpurr. 🐾 Woran arbeitest du gerade? Frag mich alles, oder sag mir, was du gern erstellen würdest.",
    chips: ["Gib mir eine TikTok-Idee für mein Produkt", "Schreib mir eine knackige Anzeigen-Caption", "Was soll ich diese Woche posten?"],
    placeholder: "Nachricht an Helpurr…",
    capFirst: "Erstelle ein kostenloses Konto, um weiterzuchatten — ohne Karte.",
    capMore: "Gefällt's dir? Erstelle ein kostenloses Konto, um weiterzuchatten, das zu speichern und loszulegen — ohne Karte.",
    foot: "Kostenlose Vorschau · {link}, um Chats zu speichern, neue zu starten & Bilder zu erstellen",
    footLink: "Registrieren",
    error: "Helpurr hatte einen Aussetzer — nochmal versuchen?",
    retry: "Erneut versuchen",
  },
  entry: {
    h2: "Starte gratis. Mach mehr für $6.99.",
    sub: "Chatte mit Helpurr und erstelle täglich ein paar Dinge, gratis — ohne Karte. Mit Creator machst du mehr, oder füge jederzeit Shop-Marketing hinzu.",
    storeHdr: "Du hast einen Shop? Pack Marketing dazu.",
    free: { name: "Free", amt: "$0", per: "für immer", feats: ["Chatte mit Helpurr, gratis", "2 Gratis-Kreationen pro Tag", "AI-Bilder oder Foto-Bearbeitungen", "Keine Karte, kein Haken"], cta: "Gratis starten" },
    creator: { tagline: "{N} Tokens zum Ausgeben, jeden Monat.", feats: ["AI-Bilder & Foto-Bearbeitung", "AI-Videos, gesichtslose Clips & Cartoons", "AI-Musik aus einem Prompt", "Jederzeit mit Token-Paketen aufladen"], cta: "Loslegen und erstellen" },
  },
  powered: { eyebrow: "Angetrieben von Frontier-KI", note: "Claude, Nano Banana, Seedream, Kling und MiniMax, zu einer Pipeline verbunden und auf deinen Katalog gerichtet. Anzeigen werden erstellt, gegen dein echtes Produktfoto geprüft und gehen erst nach deiner Freigabe live." },
  autopost: { eyebrow: "Hier erstellt. Überall gepostet.", note: "Einmal verbinden — jedes freigegebene Stück postet sich selbst: KI-Caption, Hashtags pro Plattform und die von Meta geforderte KI-Kennzeichnung inklusive.", points: ["Studio-Qualität zum Budget-Preis", "Eine KI-Kennzeichnung in jeder Caption"] },
};

const ZH: LandingCopy = {
  nav: { login: "登录", start: "免费开始" },
  hero: {
    eyebrow: "轻松创作，轻松营销",
    h1a: "想到什么就创作，",
    h1b: "一键全域营销。",
    sub: "一个创意工作室，把任意灵感变成图片、视频、微电影、歌曲和无人出镜短片；再加一个营销自动驾驶，把你店铺的商品变成广告并自动发布。为自己创作，或自动带货。",
    cta: "免费开始",
    note: "无需银行卡 · 创作无需店铺",
  },
  paths: {
    eyebrow: "一个账号，两种玩法",
    create: { h: "创作", p: "把灵感变成图片、视频、微电影、歌曲和社交短片。无需店铺。", cta: "开始创作" },
    market: { h: "营销", p: "把店铺商品变成广告、活动和自动发布的内容。", cta: "营销我的店铺" },
  },
  stats: { types: "种创作方式", channels: "自动发布到 TikTok、IG 和 FB", start: "开始 · 无需店铺", tap: "一键", free: "免费" },
  features: [
    { icon: "palette", title: "一句话创作一切", body: "输入一个灵感 — 生成任意风格的图片、短视频或原创歌曲。无需店铺，无需相机。" },
    { icon: "wand", title: "编辑你自己的照片", body: "上传照片即可换风格、变卡通、换背景或提升清晰度 — 只需描述你想要的改动。" },
    { icon: "video", title: "能带货的 UGC 视频", body: "AI 主播手持你的产品进行讲解 — 竖屏格式，适配 TikTok、Reels 和 Shorts。" },
    { icon: "cartoon", title: "病毒式卡通广告", body: "把你的产品做成全网疯传的风格 — 梦幻动漫、盒装手办、纸艺手工、黏土动画 — 或者让你的头像出镜演唱产品主题曲 Anthem。" },
    { icon: "seo", title: "SEO 文章全自动", body: "面向购买意图的文章，自动写成可直接粘贴的 HTML，月复一月为你带来免费的 Google 流量。" },
    { icon: "post", title: "自动发布", body: "每条内容按排期发布到 TikTok、Instagram 和 Facebook — 文案和标签都为传播而写。" },
    { icon: "auto", title: "一键自动驾驶", body: "选一个目标，EasyMode 生成整月内容，自动发布，并放大有效的部分。" },
    { icon: "cinema", title: "电影级广告片", body: "多场景故事广告，配旁白与产品定格收尾 — 只用一张产品图，做出电视广告的质感。" },
    { icon: "shield", title: "对照你的产品核对", body: "广告会与你的真实产品图进行核对，检查画面、文字和尺寸是否有误。" },
    { icon: "bolt", title: "点击追踪 + 加投", body: "每条内容都带追踪链接 — 看清哪条带来点击，两步加投赢家。" },
  ],
  show: {
    eyebrow: "工作室直出",
    h2: "这些是 EasyMode 的真实作品。",
    sub: "不是效果图 — 真实输出，来自同时负责你的创作与广告的同一套流水线。",
    cards: [
      { label: "Avatar AI", sub: "主播对镜头带货" },
      { label: "卡通头像", sub: "8 种病毒风格，你的主播" },
      { label: "Anthem", sub: "你的头像唱出广告" },
      { label: "广告图", sub: "经典版式，你的产品" },
      { label: "产品大片", sub: "电影级运镜，无需主播" },
      { label: "爆款帖子", sub: "帖子样式的广告，为信息流而做" },
    ],
  },
  price: {
    eyebrow: "价格",
    h2: "三档套餐，逐级解锁更强火力。",
    sub: "套餐决定你能用哪些生成器；每月代币决定你能生成多少。随时可以充值。",
    ribbon: "最受欢迎",
    perMo: "/月",
    yearAlt: "或 {Y} 美元/年 — 免费送 2 个月",
    tokensMo: "每月 {N} 代币",
    cta: "免费开始 →",
    note: "你的首个付费套餐含 7 天免费试用（需绑定银行卡）。随时取消 — 你生成的所有内容归你。",
    storeRibbon: "店铺首选",
    tiers: {
      STARTER: [
        "基于经典广告版式的 AI 广告图",
        "SEO 文章，自动撰写，HTML 可直接粘贴",
        "文案 + 标签，自动发布到 TikTok、IG 和 Facebook",
        "AI 产品文案与广告文案",
      ],
      STUDIO: [
        "包含 Starter 全部功能 — 并解锁所有视频生成器",
        "Avatar AI 与 Product Highlight — 主播或电影感",
        "Anthem 主题曲 + 全部 8 种卡通头像风格",
        "Campaign Autopilot — 整月内容，自动投放",
      ],
      ANTHEM: [
        "全部生成器，代币近 2 倍（每月 1,600）",
        "单次生成最划算 — 适合每日发布",
        "最大规模的 Autopilot 营销活动（Go Viral 级）",
        "营销活动代币费用折扣",
      ],
    },
  },
  faq: {
    eyebrow: "常见问题",
    h2: "大家常问的。",
    items: [
      { q: "代币是怎么用的？", a: "套餐决定你能用哪些生成器（Starter：图片和文章；Studio 与 Legend：全部生成器）。代币决定你能生成多少 — 每月自动补充，也可随时充值。代币永远不能解锁套餐之外的生成器。" },
      { q: "免费试用包含什么？", a: "你的首个付费套餐含 7 天免费试用（需绑定银行卡）。Starter、Studio 或 Legend 试用期间全部生成器解锁 — 真正的视频、卡通风格、甚至你的 Anthem — 按你所选套餐的代币额度，最多 400。第 7 天前取消则分文不付。" },
      { q: "降级会怎样？", a: "你保留或发布过的内容都保留在档案库里。只有新的生成受当前套餐限制。" },
      { q: "内容会标注为 AI 吗？", a: "会 — EasyMode 发布的每条内容都带 #EasyModeAi 标签，帮助你的店铺符合 AI 披露规范。" },
    ],
  },
  compare: {
    eyebrow: "从其他工具转来？",
    h2a: "还在折腾 ",
    h2b: "Zeely 或 Arcads？",
    sub: "如果你用过其他工具，这就是商家改用 EasyMode 的原因。",
    themH: "老办法",
    usH: "EasyMode",
    them: [
      "视频、文章、图片、发布各用一个应用",
      "每条内容仍要手动排期和发布",
      "按视频计费，越成长越贵",
      "通用 AI，不了解你的商品目录",
    ],
    us: [
      "视频、文章、图片和落地页，一个应用全搞定",
      "按排期自动发布到 TikTok、Instagram 和 Facebook",
      "一个代币钱包 — 想怎么花就怎么花",
      "每条内容都基于你的真实产品",
    ],
  },
  band: {
    h2: "为没有营销团队的创始人而生。",
    p: "几分钟完成设置。一觉醒来，内容已做好、已发布、正在起效。",
    cta: "获取 EasyMode",
  },
  footer: { copy: "创意无限，营销无界，一切轻松搞定。" },
  heroTag: "▶ 真实作品 — 由 EasyMode 生成并配音",
  heroSound: { on: "点按开启声音", off: "声音已开 · 点按静音" },
  footerNav: { pricing: "价格", privacy: "隐私", terms: "条款", contact: "联系我们", affiliates: "合作推广" },
  chat: {
    eyebrow: "认识 Helpurr",
    h2: "免费聊天，无需注册。",
    sub: "你的 AI 创意伙伴 — 什么都能问、一起头脑风暴、规划帖子。等你真想动手做时，免费账号两秒就能搞定。",
    greeting: "嘿 — 我是 Helpurr。🐾 你在忙什么？随便问我，或者告诉我你想做点什么。",
    chips: ["给我一个适合我产品的 TikTok 点子", "帮我写一句有冲击力的广告文案", "这周我该发什么？"],
    placeholder: "给 Helpurr 发消息…",
    capFirst: "创建免费账号即可继续聊天 — 无需银行卡。",
    capMore: "喜欢吗？创建免费账号即可继续聊天、保存内容并开始创作 — 无需银行卡。",
    foot: "免费预览 · {link}即可保存聊天、开启新对话并生成图片",
    footLink: "注册",
    error: "Helpurr 出了点小状况 — 再试一次好吗？",
    retry: "重试",
  },
  entry: {
    h2: "免费开始，$6.99 做得更多。",
    sub: "和 Helpurr 聊天，每天免费做上几样东西——无需银行卡。升级 Creator 做得更多，或随时加上店铺营销。",
    storeHdr: "在经营店铺？加上营销吧。",
    free: { name: "Free", amt: "$0", per: "永久", feats: ["和 Helpurr 聊天，免费", "每天 2 次免费创作", "AI 图片或照片编辑", "无需银行卡，绝无套路"], cta: "免费开始" },
    creator: { tagline: "每月 {N} 代币，随心使用。", feats: ["AI 图片与照片编辑", "AI 视频、无人出镜短片和卡通", "一句话生成 AI 音乐", "随时用代币包充值"], cta: "开始创作" },
  },
  powered: { eyebrow: "由前沿 AI 驱动", note: "Claude、Nano Banana、Seedream、Kling 和 MiniMax 等前沿模型接入同一条流水线，直连你的商品目录。广告生成后会与你的真实产品图进行核对，发布前由你亲自审核。" },
  autopost: { eyebrow: "在这里创作，发布到所有平台", note: "只需绑定一次社交账号，每条通过审核的内容都能自动发布——AI 文案、平台专属话题标签，以及 Meta 要求的 AI 声明标签，全部自动处理。", points: ["大工作室品质，预算价格", "每条文案都带 AI 声明标签"] },
};

const UR: LandingCopy = {
  "nav": {
    "login": "لاگ اِن",
    "start": "مفت شروع کریں"
  },
  "hero": {
    "eyebrow": "بنائیں + مارکیٹ کریں، ایزی موڈ پر",
    "h1a": "کچھ بھی بنائیں۔ ",
    "h1b": "ہر چیز مارکیٹ کریں۔",
    "sub": "ایک تخلیقی اسٹوڈیو جو کسی بھی پرامپٹ کو تصاویر، ویڈیوز، مختصر فلموں، گانوں اور بغیر چہرے والی کلپس میں بدل دیتا ہے — اور ساتھ ایک مارکیٹنگ آٹو پائلٹ جو آپ کے اسٹور کی پروڈکٹس کو اشتہارات میں ڈھال کر خودکار پوسٹ کرتا ہے۔ صرف اپنے لیے بنائیں، یا آٹو پائلٹ پر فروخت کریں۔",
    "cta": "مفت شروع کریں",
    "note": "کارڈ کی ضرورت نہیں · بنانے کے لیے اسٹور کی ضرورت نہیں"
  },
  "paths": {
    "eyebrow": "دو پہلو، ایک لاگ اِن",
    "create": {
      "h": "بنائیں",
      "p": "ایک پرامپٹ کو تصاویر، ویڈیوز، مختصر فلموں، گانوں اور بغیر چہرے والی سوشل کلپس میں بدلیں۔ اسٹور کی ضرورت نہیں۔",
      "cta": "بنانا شروع کریں"
    },
    "market": {
      "h": "مارکیٹ کریں",
      "p": "اپنے اسٹور کی پروڈکٹس کو ایسے اشتہارات، مہمات اور خودکار پوسٹس میں بدلیں جو فروخت کریں۔",
      "cta": "میرا اسٹور مارکیٹ کریں"
    }
  },
  "stats": {
    "types": "بنانے کے طریقے",
    "channels": "TikTok، IG & FB پر آٹو-پوسٹ",
    "start": "شروع کرنے کے لیے · اسٹور کی ضرورت نہیں",
    "tap": "1-ٹیپ",
    "free": "مفت"
  },
  "features": [
    {
      "icon": "palette",
      "title": "ایک پرامپٹ سے کچھ بھی بنائیں",
      "body": "ایک آئیڈیا لکھیں — کسی بھی آرٹ اسٹائل میں مکمل تصویر، ایک مختصر ویڈیو، یا ایک اوریجنل گانا حاصل کریں۔ نہ اسٹور، نہ کیمرہ، نہ کوئی بریف۔"
    },
    {
      "icon": "wand",
      "title": "اپنی تصاویر خود ایڈٹ کریں",
      "body": "ایک تصویر اپ لوڈ کریں اور اسے نیا اسٹائل دیں، کارٹون بنائیں، بیک گراؤنڈ بدلیں یا کوالٹی بہتر کریں — بس تبدیلی بیان کریں۔"
    },
    {
      "icon": "video",
      "title": "ایسی UGC ویڈیوز جو فروخت کریں",
      "body": "AI پریزینٹرز آپ کی پروڈکٹ ہاتھ میں پکڑ کر اس کی تعریف کرتے ہیں — TikTok، Reels & Shorts کے لیے عمودی فارمیٹ میں۔"
    },
    {
      "icon": "cartoon",
      "title": "وائرل انداز کے کارٹون اشتہارات",
      "body": "آپ کی پروڈکٹ انہی فارمیٹس میں جو انٹرنیٹ پہلے ہی شیئر کرتا ہے — dream anime، باکسڈ ایکشن فگر، پیپر کرافٹ، کلے میشن — یا ایک Anthem جو آپ کا اوتار کیمرے پر گاتا ہے۔"
    },
    {
      "icon": "seo",
      "title": "آٹو پائلٹ پر SEO آرٹیکلز",
      "body": "خریدار کی نیت پر مبنی آرٹیکلز، آپ کے لیے تیار شدہ HTML میں لکھے گئے، جو مہینے بہ مہینے مفت Google ٹریفک لاتے ہیں۔"
    },
    {
      "icon": "post",
      "title": "آپ کے لیے خودکار پوسٹ",
      "body": "ہر نیا مواد ایک شیڈول پر TikTok، Instagram & Facebook پر جاتا ہے — کیپشنز اور ہیش ٹیگز ایسے لکھے گئے کہ دور تک پہنچیں۔"
    },
    {
      "icon": "auto",
      "title": "ون-ٹیپ آٹو پائلٹ",
      "body": "ایک مقصد چنیں۔ EasyMode پورے مہینے کا مواد تیار کرتا ہے، اسے لانچ کرتا ہے، اور جو کامیاب ہو اسے بڑھاتا ہے۔"
    },
    {
      "icon": "cinema",
      "title": "سنیمائی کمرشلز",
      "body": "وائس اوور اور پیک شاٹ اختتام کے ساتھ ایک کئی مناظر پر مشتمل کہانی والا اشتہار — بڑے بجٹ والی TV انرجی، صرف ایک پروڈکٹ فوٹو سے تیار۔"
    },
    {
      "icon": "shield",
      "title": "آپ کی پروڈکٹ سے ملا کر جانچا گیا",
      "body": "اشتہارات آپ کی اصل پروڈکٹ فوٹو سے ملا کر جانچے جاتے ہیں — غلط آرٹ ورک، غلط ٹیکسٹ یا غلط سائز کی تلاش میں۔"
    },
    {
      "icon": "bolt",
      "title": "کلک ٹریکنگ + Boost",
      "body": "ہر پوسٹ کے ساتھ ایک ٹریک شدہ لنک ہوتا ہے — دیکھیں کون سا مواد کلکس کماتا ہے، پھر جیتنے والے کو دو ٹیپس میں بوسٹ کریں۔"
    }
  ],
  "show": {
    "eyebrow": "سیدھا اسٹوڈیو سے",
    "h2": "یہ اصل EasyMode آؤٹ پٹ ہے۔",
    "sub": "صرف نمونے نہیں — یہ وہی اصل نتائج ہیں جو آپ کی تخلیقات اور اشتہارات کے پیچھے کام کرنے والے پائپ لائنز سے نکلتے ہیں۔",
    "cards": [
      {
        "label": "اوتار AI",
        "sub": "ایک پریزینٹر کیمرے کے سامنے اسے بیچتا ہے"
      },
      {
        "label": "کارٹون اوتار",
        "sub": "8 وائرل اسٹائلز، آپ کا اپنا پریزینٹر"
      },
      {
        "label": "Anthem",
        "sub": "آپ کا اوتار آپ کا اشتہار گا کر سناتا ہے"
      },
      {
        "label": "تصویری اشتہارات",
        "sub": "مشہور فارمیٹس، آپ کی پروڈکٹ"
      },
      {
        "label": "پروڈکٹ ہائی لائٹ",
        "sub": "سنیمائی حرکت، بغیر کسی پریزینٹر کے"
      },
      {
        "label": "وائرل پوسٹ",
        "sub": "فیڈ کے لیے پوسٹ کی طرز کا اشتہار"
      }
    ]
  },
  "price": {
    "eyebrow": "قیمتیں",
    "h2": "تین پلانز۔ ہر اگلا پلان مزید دم خم کھولتا ہے۔",
    "sub": "آپ کا پلان جنریٹرز کھولتا ہے؛ ماہانہ tokens طے کرتے ہیں کہ آپ کتنا بناتے ہیں۔ کسی بھی وقت top up کریں۔",
    "ribbon": "سب سے مقبول",
    "perMo": "/ماہ",
    "yearAlt": "یا ${Y}/سال — 2 مہینے مفت",
    "tokensMo": "{N} tokens / ماہ",
    "cta": "مفت شروع کریں →",
    "note": "آپ کا پہلا پیڈ پلان 7 دن کے مفت ٹرائل سے شروع ہوتا ہے (کارڈ درکار)۔ جب چاہیں منسوخ کریں — جو کچھ آپ نے بنایا، وہ آپ ہی کا رہے گا۔",
    "storeRibbon": "اسٹورز کے لیے بہترین",
    "tiers": {
      "STARTER": [
        "مشہور ایڈ فارمیٹس پر مبنی AI تصویری اشتہارات",
        "SEO آرٹیکلز، آپ کے لیے لکھے گئے اور پیسٹ کرنے کے لیے تیار",
        "کیپشنز + hashtags، خودکار طور پر TikTok، IG اور Facebook پر پوسٹ",
        "AI پروڈکٹ لسٹنگز اور ایڈ کاپی"
      ],
      "STUDIO": [
        "Starter کی ہر چیز — اور ساتھ ہر ویڈیو جنریٹر بھی",
        "اوتار AI اور پروڈکٹ ہائی لائٹ — پریزینٹر یا سنیمائی",
        "Anthem + تمام 8 کارٹون اوتار اسٹائلز شامل",
        "Campaign Autopilot — ایک مہینے کا کانٹینٹ، آپ کے لیے لانچ شدہ"
      ],
      "ANTHEM": [
        "ہر جنریٹر، تقریباً 2× tokens (1,600/ماہ)",
        "فی جنریشن بہترین قیمت — روزانہ پوسٹنگ کے لیے بنایا گیا",
        "سب سے بڑے Campaign Autopilot مکسز (Go Viral اسکیل)",
        "کمپین پر tokens کی لاگت میں رعایت"
      ]
    }
  },
  "faq": {
    "eyebrow": "سوالات",
    "h2": "وہ سوال جو لوگ اکثر پوچھتے ہیں۔",
    "items": [
      {
        "q": "tokens کیسے کام کرتے ہیں؟",
        "a": "آپ کا پلان یہ کھولتا ہے کہ آپ کون سے جنریٹرز استعمال کر سکتے ہیں (Starter: امیجز اور آرٹیکلز؛ Studio اور Legend: ہر جنریٹر، ویڈیو سے لے کر Anthem تک)۔ Tokens یہ طے کرتے ہیں کہ آپ کتنا بناتے ہیں — ہر پلان ماہانہ دوبارہ بھرتا ہے، اور آپ جب چاہیں top up کر سکتے ہیں۔ Tokens کبھی ایسا جنریٹر نہیں کھولتے جو آپ کے پلان میں شامل نہ ہو۔"
      },
      {
        "q": "مفت ٹرائل میں کیا کچھ شامل ہے؟",
        "a": "آپ کا پہلا پیڈ پلان 7 مفت دنوں سے شروع ہوتا ہے (کارڈ درکار)۔ Starter، Studio یا Legend پر ہر جنریٹر کھلا ہوتا ہے — اصل ویڈیوز، کارٹون اسٹائلز، حتیٰ کہ آپ کا Anthem بھی — آپ کے پلان کے token الاؤنس پر، 400 تک۔ ساتویں دن سے پہلے منسوخ کریں اور ایک پیسہ ادا نہ کریں۔"
      },
      {
        "q": "اگر میں اپنا پلان کم کر دوں تو کیا ہوگا؟",
        "a": "آپ نے جو کچھ محفوظ یا پوسٹ کیا، وہ سب آپ کے آرکائیو میں رہتا ہے۔ صرف نئی جنریشن ہی آپ کے موجودہ پلان سے محدود ہوتی ہے۔"
      },
      {
        "q": "کیا کانٹینٹ پر AI کا لیبل لگایا جاتا ہے؟",
        "a": "جی ہاں — EasyMode جو بھی پوسٹ شائع کرتا ہے اس پر #EasyModeAi ٹیگ ہوتا ہے، جو آپ کے اسٹور کو AI ظاہر کرنے کے اصولوں اور FTC رہنمائی کے مطابق رکھنے میں مدد کرتا ہے۔"
      }
    ]
  },
  "compare": {
    "eyebrow": "کسی اور ٹول سے آ رہے ہیں؟",
    "h2a": "ابھی تک فیصلہ نہیں کر پا رہے — ",
    "h2b": "Zeely یا Arcads؟",
    "sub": "اگر آپ دوسرے ٹولز آزما چکے ہیں، تو یہ ہے کہ مرچنٹس EasyMode کیوں اپناتے ہیں۔",
    "themH": "عام طریقہ",
    "usH": "EasyMode",
    "them": [
      "ویڈیوز، آرٹیکلز، امیجز اور پوسٹنگ کے لیے الگ الگ ایپ",
      "ہر پوسٹ آپ کو اب بھی خود شیڈول اور ہاتھ سے پوسٹ کرنی پڑتی ہے",
      "فی ویڈیو قیمت — جتنا بڑھیں گے، اتنا زیادہ بھریں گے",
      "عام AI جو آپ کے کیٹلاگ کو جانتا ہی نہیں"
    ],
    "us": [
      "ویڈیوز، آرٹیکلز، امیجز اور لینڈنگ پیجز — سب ایک ہی ایپ میں",
      "TikTok، Instagram اور Facebook پر مقررہ شیڈول کے مطابق خودکار پوسٹنگ",
      "ایک آسان ٹوکن والیٹ — جس پر چاہیں خرچ کریں",
      "ہر چیز آپ کی اصل پروڈکٹس سے بنی ہوئی"
    ]
  },
  "band": {
    "h2": "ان فاؤنڈرز کے لیے بنایا گیا جن کے پاس مارکیٹنگ ٹیم نہیں۔",
    "p": "بس چند منٹ میں سیٹ اپ کریں۔ صبح اٹھیں تو مواد تیار، پوسٹ ہو چکا اور کام کرتا ہوا۔",
    "cta": "EasyMode حاصل کریں"
  },
  "footer": {
    "copy": "کچھ بھی تخلیق کریں۔ ہر چیز کی مارکیٹنگ کریں۔ آسان انداز میں۔"
  },
  "heroTag": "▶ اصل آؤٹ پٹ — EasyMode سے تیار اور آواز شدہ",
  "heroSound": { "on": "آواز کے لیے ٹیپ کریں", "off": "آواز آن · بند کرنے کے لیے ٹیپ کریں" },
  "footerNav": { "pricing": "قیمتیں", "privacy": "رازداری", "terms": "شرائط", "contact": "رابطہ", "affiliates": "ایفیلی ایٹس" },
  "chat": {
    "eyebrow": "Helpurr سے ملیں",
    "h2": "مفت چیٹ کریں۔ کوئی سائن اپ نہیں۔",
    "sub": "آپ کا AI تخلیقی ساتھی — کچھ بھی پوچھیں، آئیڈیاز سوچیں، پوسٹ کی منصوبہ بندی کریں۔ جب واقعی بنانا چاہیں، تو مفت اکاؤنٹ دو سیکنڈ میں بن جاتا ہے۔",
    "greeting": "ہیلو — میں Helpurr ہوں۔ 🐾 آپ کس چیز پر کام کر رہے ہیں؟ مجھ سے کچھ بھی پوچھیں، یا بتائیں آپ کیا بنانا چاہیں گے۔",
    "chips": ["میری پروڈکٹ کے لیے ایک TikTok آئیڈیا دیں", "میرے لیے ایک زوردار ایڈ کیپشن لکھیں", "اس ہفتے مجھے کیا پوسٹ کرنا چاہیے؟"],
    "placeholder": "Helpurr کو پیغام بھیجیں…",
    "capFirst": "چیٹ جاری رکھنے کے لیے مفت اکاؤنٹ بنائیں — کارڈ کی ضرورت نہیں۔",
    "capMore": "پسند آ رہا ہے؟ چیٹ جاری رکھنے، اسے محفوظ کرنے اور بنانا شروع کرنے کے لیے مفت اکاؤنٹ بنائیں — کارڈ کی ضرورت نہیں۔",
    "foot": "مفت پیش منظر · چیٹس محفوظ کرنے، نئی شروع کرنے اور امیجز بنانے کے لیے {link}",
    "footLink": "سائن اپ کریں",
    "error": "Helpurr کو ایک رکاوٹ پیش آئی — دوبارہ کوشش کریں؟",
    "retry": "دوبارہ کوشش کریں"
  },
  "powered": {
    "eyebrow": "جدید ترین AI کی طاقت سے",
    "note": "Claude، Nano Banana، Seedream، Kling اور MiniMax — سب ایک ہی پائپ لائن میں جُڑے اور آپ کے کیٹلاگ پر مرکوز۔ اشتہارات بنائے جاتے ہیں، آپ کی اصل پروڈکٹ فوٹو سے ملا کر جانچے جاتے ہیں، اور پھر شائع ہونے سے پہلے آپ خود انہیں منظور کرتے ہیں۔"
  },
  "autopost": {
    "eyebrow": "یہیں بنائیں۔ ہر جگہ پوسٹ کریں۔",
    "note": "اپنے سوشل اکاؤنٹس ایک بار لنک کریں، پھر ہر منظور شدہ چیز خود شائع ہو سکتی ہے — AI کیپشن، ہر پلیٹ فارم کے لیے الگ ہیش ٹیگز، اور وہ AI-disclosure ٹیگ جو اب Meta لازمی قرار دیتا ہے، سب خودکار طور پر۔",
    "points": [
      "بڑے اسٹوڈیو جیسا نتیجہ، کم قیمت پر",
      "ہر کیپشن پر AI-disclosure ٹیگ"
    ]
  },
  "entry": {
    "h2": "مفت شروع کریں۔ صرف $6.99 میں زیادہ بنائیں۔",
    "sub": "Helpurr سے بات کریں اور روزانہ چند چیزیں مفت بنائیں — بغیر کارڈ کے۔ Creator کے ساتھ زیادہ بنائیں، یا جب چاہیں اسٹور مارکیٹنگ شامل کریں۔",
    "storeHdr": "اسٹور چلا رہے ہیں؟ مارکیٹنگ شامل کریں۔",
    "free": { "name": "Free", "amt": "$0", "per": "ہمیشہ کے لیے", "feats": ["Helpurr سے بات کریں، مفت", "روزانہ 2 مفت تخلیقات", "AI تصاویر یا فوٹو ایڈٹس", "نہ کارڈ، نہ کوئی جھنجھٹ"], "cta": "مفت شروع کریں" },
    "creator": { "tagline": "ہر مہینے خرچ کرنے کے لیے {N} ٹوکنز۔", "feats": ["AI تصاویر اور فوٹو ایڈٹس", "AI ویڈیوز، بے چہرہ کلپس اور کارٹون", "ایک جملے سے AI موسیقی", "جب چاہیں ٹوکن پیک سے ری چارج کریں"], "cta": "تخلیق شروع کریں" }
  }
};

export const LANDING_I18N: Record<LangKey, LandingCopy> = { en: EN, es: ES, fr: FR, de: DE, zh: ZH, ur: UR };

export function detectLang(): LangKey {
  try {
    const saved = localStorage.getItem("emLang") as LangKey | null;
    if (saved && LANDING_I18N[saved]) return saved;
    const nav = (navigator.language || "en").toLowerCase();
    if (nav.startsWith("es")) return "es";
    if (nav.startsWith("fr")) return "fr";
    if (nav.startsWith("de")) return "de";
    if (nav.startsWith("zh")) return "zh";
    if (nav.startsWith("ur")) return "ur";
  } catch { /* SSR / privacy mode */ }
  return "en";
}
