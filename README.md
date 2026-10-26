# Furniture & Sofa Visualizer 🛋️✨

An AI-powered furniture visualizer web application built with **Next.js**, **Cloudflare Pages Functions**, and **OpenAI**. 

Upload a photo of your actual living room and select any sofa (or upload a custom design). The system uses **GPT-4o Vision** combined with **OpenAI's latest image generation models** to photorealistically composite the sofa into your space—preserving the exact room layout, wall colors, flooring, perspective, and natural daylight.

🔗 **Live Deployment:** [https://sofa-visualizer.pages.dev](https://sofa-visualizer.pages.dev)  
📦 **GitHub Repository:** [https://github.com/KshitijSawarkar/Furniture-Visualizer](https://github.com/KshitijSawarkar/Furniture-Visualizer)

---

## ✨ Features

- **2-Step Studio Workflow**:
  1. **Upload Room**: Take or upload a photo of your living room. Built-in client-side canvas compression automatically normalizes high-resolution photos for instant processing.
  2. **Choose or Upload Sofa**: Pick from curated styles (Scandinavian, Modern Minimalist, Italian Leather, Chesterfield, Japandi) or upload your own furniture photo.
  3. **Visualizer**: Click the prominent **Visualizer** button to render your photorealistic composite.
- **Architectural Room Preservation Engine**:
  - Leverages **GPT-4o Vision** to extract the room's exact architectural identity (wall paint, texture, baseboards, floor material, ceiling fixtures, camera angle, and natural lighting).
  - Injects these exact visual signatures into an authoritative 5-rule photorealistic rendering specification.
- **True Sofa Fidelity**:
  - Maintains the exact silhouette, fabric texture, stitching, cushion firmness, and color palette of the selected sofa.
- **Edge Architecture on Cloudflare**:
  - Zero cold starts with static client delivery via Cloudflare Pages and serverless API handling via Cloudflare Pages Functions.
- **BYOK (Bring Your Own Key) Support**:
  - Securely configure an OpenAI API key via the in-app Settings modal, or configure `OPENAI_API_KEY` server-side in Cloudflare Pages environment variables.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (Static Export / SSG)
- **Deployment & Edge**: [Cloudflare Pages](https://pages.cloudflare.com/) + Cloudflare Pages Functions
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **AI Models**:
  - **Vision / Scene Parsing**: OpenAI `gpt-4o-mini`
  - **Photorealistic Generation**: OpenAI `gpt-image-1.5`, `gpt-image-1`, `dall-e-3`

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- An OpenAI API Key with active credits ([platform.openai.com](https://platform.openai.com))

### Local Development

1. **Clone the repository**:
   ```bash
   git clone https://github.com/KshitijSawarkar/Furniture-Visualizer.git
   cd Furniture-Visualizer
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables** (optional for local edge testing):
   Create a `.env` or `.env.local` file:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   ```
   *(Alternatively, enter your API key directly into the application's Settings modal in the browser).*

4. **Run the local development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to view the studio.

---

## 🚢 Deployment

### Cloudflare Pages

1. **Build the production export**:
   ```bash
   npm run build
   ```
   The static site will be generated into the `out/` directory.

2. **Deploy to Cloudflare Pages**:
   Using Wrangler:
   ```bash
   npx wrangler pages deploy out --project-name=sofa-visualizer
   ```
   Or connect your GitHub repository directly in the Cloudflare Pages Dashboard with:
   - **Framework preset**: `Next.js (Static HTML Export)`
   - **Build command**: `npm run build`
   - **Build output directory**: `out`

3. **Add Environment Variable**:
   In Cloudflare Pages Dashboard:
   - Navigate to **Settings** > **Environment variables**.
   - Add `OPENAI_API_KEY` with your OpenAI secret key (`sk-...`).

---

## 📄 License

MIT © [Kshitij Sawarkar](https://github.com/KshitijSawarkar)
