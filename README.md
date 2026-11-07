# Wakefit AI Furniture Visualizer (Sofa & Bed) 🛋️🛏️✨

An AI-powered furniture visualizer web application built with **Next.js**, **Cloudflare Pages Functions**, and **OpenAI**. 

Upload a photo of your actual room, choose any sofa or bed (or upload your own custom reference design), and let the **OpenAI Image Editing Engine** realistically place or replace the furniture in your space—faithfully preserving room architecture, layout, camera angles, perspective, materials, and lighting.

📦 **GitHub Repository:** [https://github.com/KshitijSawarkar/Wakefit-Visualizer](https://github.com/KshitijSawarkar/Wakefit-Visualizer)  
🔗 **Live Deployment:** [https://wakefit-visualizer.pages.dev](https://wakefit-visualizer.pages.dev)  

---

## ✨ Features

- **Dual Studio Tabs**:
  - **🛋️ Sofa Visualizer**: Replace existing living room sofas with curated modular sectionals, Japandi low-platform sofas, Chesterfield leather settees, or custom reference images.
  - **🛏️ Bed Visualizer**: Replace existing bedroom beds with Nordic oak platform beds, Milan bouclé wingback beds, Italian leather channel beds, hydraulic storage beds, or custom reference photos.
- **2-Step Studio Workflow**:
  1. **Upload Room**: Take or upload a photo of your room. Built-in canvas compression automatically normalizes high-resolution photos for instant processing.
  2. **Choose or Upload Furniture**: Pick from curated styles or upload your own reference photo.
  3. **Visualizer**: Click the prominent **Visualizer** button to render your photorealistic composite.
- **Architectural Room Invariance Engine**:
  - Enforces strict 5-rule photorealistic rendering invariance.
  - Zero camera zoom/crop drift, zero alterations to room walls, flooring, windows, doors, or adjacent furniture.
- **Edge Architecture on Cloudflare**:
  - Zero cold starts with static client delivery via Cloudflare Pages and serverless API handling via Cloudflare Pages Functions.
- **BYOK (Bring Your Own Key) Support**:
  - Securely configure an OpenAI API key via the in-app Settings modal or via `.dev.vars` locally.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (Static Export / SSG)
- **Deployment & Edge**: [Cloudflare Pages](https://pages.cloudflare.com/) + Cloudflare Pages Functions
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **AI Models**: OpenAI Image Inpainting / Editing (`gpt-image-2.5-sunburst`, `dall-e-3`)

---

## 💻 Local Testing & Setup (How to save and use OpenAI API locally)

You have **two simple ways** to use your OpenAI API key locally:

### Option 1: In the App Settings UI (Easiest — No files needed!)
1. Start the server (see below).
2. Open the app in your browser and click **Settings** (`⚙️`) in the top-right header.
3. Paste your OpenAI API key (`sk-proj-...` or `sk-...`) in the **OpenAI API Key (BYOK)** field.
4. Click **Save Settings**.
5. Your key is stored in memory and sent with your visualization requests.

### Option 2: Save on Disk in `.dev.vars` (Automatic for local server)
Cloudflare Pages Functions look for a `.dev.vars` file in the project root during local testing:

1. Create a `.dev.vars` file in the root folder (a template is provided in [`.dev.vars.example`](file:///.dev.vars.example)):
   ```bash
   cp .dev.vars.example .dev.vars
   ```
2. Open `.dev.vars` in your editor and paste your key:
   ```env
   OPENAI_API_KEY=sk-proj-your_actual_openai_key_here
   OPENAI_IMAGE_MODEL=gpt-image-2.5-sunburst
   OPENAI_IMAGE_QUALITY=high
   ```
   > 🔒 **Security Note:** `.dev.vars` is already included in [`.gitignore`](file:///.gitignore) and will **never** be committed to GitHub or leaked publicly.

---

### Running the App Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run full-stack local server (Frontend + Cloudflare Functions API)**:
   ```bash
   npm run local
   ```
   This builds the Next.js static files and launches Wrangler Pages local dev at **`http://localhost:8788`**. Both the frontend and the `/api/visualize` endpoint with your `.dev.vars` key will be live and fully functional!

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
   npx wrangler pages deploy out --project-name=wakefit-visualizer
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
