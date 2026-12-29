# 🌊 Maré Maragogi

PWA mobile-first e 100% offline para acompanhar a **altura da maré em tempo real em Maragogi-AL**, planejar caminhadas na praia e consultar clima, sol e lua no celular.

---

## ✨ Funcionalidades

- **Altura da maré em tempo real (offline):** interpolação cossenoidal contínua a partir dos horários oficiais de Maragogi (`Dez 2026 – Dez 2027`), sempre no fuso de Alagoas (`America/Maceio`), indicando se está **Enchendo** ou **Secando**.
- **Gráfico interativo:** curva suave com marcador ao vivo e deslize do dedo sobre a curva para consultar a altura exata em qualquer horário do dia.
- **Janelas de caminhada inteligentes:** calcula os melhores horários do dia abaixo da sua altura limite (ajustável entre `0.40 m` e `1.50 m`) e por período preferido (**Luz do dia**, **Manhã**, **Tarde** ou **24h**), além do resumo dos **próximos 5 dias**.
- **Seletor rápido de data e calendário:** setas `< >`, gesto de deslizar no topo e modal rápido para pular entre dias e meses (`Dez 2026` a `Dez 2027`) mostrando a menor maré de cada dia.
- **Sol e Lua (offline):** nascer do sol, pôr do sol, fase lunar simplificada (**Nova**, **Crescente**, **Cheia**, **Minguante**), iluminação e nascer da lua via `suncalc`.
- **Clima e vento:** integração gratuita com **Open-Meteo** (sem API key), mostrando condições de **Hoje**, sensação térmica, umidade, chuva, vento e **previsão dos próximos 7 dias** com cache local de 30 minutos.
- **Experiência de app nativo (PWA):** instalável na Tela de Início do iPhone e Android, funcionando sem internet na praia, sem barras de rolagem e com virada automática de dia à meia-noite.

---

## 🛠️ Tecnologias

- **React** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **vite-plugin-pwa** (Service Worker + Manifest)
- **suncalc** (cálculo astronômico offline)
- **lucide-react** (ícones)
- **Open-Meteo API** (previsão do tempo)

---

## 📁 Estrutura principal

```text
src/
├── components/
│   ├── HomeView.tsx          # Tela principal (clima, lua, maré ao vivo, gráfico e janelas)
│   ├── TideChart.tsx         # Gráfico SVG interativo com scrubbing
│   ├── DatePickerSheet.tsx   # Seletor rápido de data e mês
│   ├── CalendarView.tsx      # Calendário mensal (Dez 2026 – Dez 2027)
│   ├── WeatherView.tsx       # Clima atual, sol/lua e próximos 7 dias
│   ├── SettingsView.tsx      # Limite/horário de caminhada e guia de instalação PWA
│   ├── MoonIcon.tsx          # Disco lunar em SVG
│   └── WeatherGlyph.tsx      # Ícones do tempo
├── hooks/
│   ├── useNowMaragogi.ts     # Relógio ao vivo no fuso America/Maceio
│   ├── useSettings.ts        # Preferências salvas no localStorage
│   ├── useWeather.ts         # Cache e atualização do clima
│   └── usePwaInstall.ts      # Detecção e prompt de instalação PWA
├── lib/
│   ├── tideEngine.ts         # Interpolação cossenoidal e janelas de caminhada
│   ├── astronomy.ts          # Sol e Lua em Maragogi (-9.0122, -35.2225)
│   └── weather.ts            # Cliente Open-Meteo com fallback offline
└── data/
    └── mares-maragogi.json   # Tábua de marés embutida (Dez 2026 – Dez 2027)
```

---

## 🚀 Como rodar localmente

```bash
npm install
npm run dev
```

Para gerar a build de produção (com Service Worker e Manifest PWA):

```bash
npm run build
npm run preview
```

---

## ☁️ Deploy na Vercel e instalação no celular

1. Importe este repositório na [Vercel](https://vercel.com) (framework **Vite** detectado automaticamente).
2. Abra o link HTTPS gerado no celular:
   - **iPhone (Safari):** toque em **Compartilhar → Adicionar à Tela de Início**.
   - **Android (Chrome):** toque em **Instalar app** (ou pelo menu `⋮`).
3. Abra o ícone uma vez com internet para carregar o clima; a tábua de marés, lua e sol ficam disponíveis **100% offline**.

---

## 📊 Dados

- **Tábua de marés:** Maragogi-AL (`Dezembro 2026` a `Dezembro 2027`), incluída localmente no app (inclui `30/11/2026` apenas para suavizar a curva na virada para `01/12/2026`).
- **Coordenadas:** `-9.0122, -35.2225` (Maragogi-AL, `America/Maceio` / UTC-3).
