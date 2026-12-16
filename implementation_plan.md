# Home Page Redesign & Compact Product Cards with Messaging Modal

**Goal**: Streamline the Home page UI, remove theory content, add a top navigation menu with icons, shrink product cards, and enable real‑time chat/voice messaging directly from a product.

## User Review Required
> [!IMPORTANT]
> Review the proposed component hierarchy and UI sizing before we start coding. Let me know if you prefer a different icon set or want additional menu items.

## Proposed Changes
---
### 1. Home Page (`src/pages/Home/Home.jsx` & `Home.css`)
- **Remove** the `FEATURES` array and the entire *Features* section.
- **Add** a new top menu bar (`HomeTopMenu.jsx`) containing:
  - Home icon (`FiHome`)
  - Products icon (`FiShoppingBag`)
  - Cart icon (`FiShoppingCart`)
  - Messages icon (`FiMessageSquare`)
- **Adjust** hero section height (`min-height: 70vh`) and reduce padding.
- **Update** the *Featured Products* section to use a new smaller card component (`CompactProductCard.jsx`).
- **Update** CSS: reduce `.section` padding, card dimensions, font‑sizes, and spacing.

---
### 2. Compact Product Card (`src/components/CompactProductCard/CompactProductCard.jsx` & CSS)
- Derive from existing `ProductCard` but:
  - Width: `calc(25% - 12px)` on desktop, `calc(50% - 12px)` on tablet, `100%` on mobile.
  - Image height: `140px`.
  - Font‑size: `0.85rem` for name, `0.78rem` for price.
  - Add two new action buttons:
    - **Message** (`FiMessageSquare`) – opens a modal chat with the farmer.
    - **Voice** (`FiMic`) – opens a voice‑record UI inside the same modal.
- Include optional chaining for `product.farmer` to avoid crashes.

---
### 3. Messaging Modal (`src/components/MessageModal/MessageModal.jsx` & CSS)
- Re‑use the existing `Messages` logic but render inside a modal overlay.
- Props: `farmerId`, `farmerName`, `onClose`.
- Inside the modal:
  - Header with farmer avatar/name and a **Close** button.
  - Chat area (same as current `Messages` component).
  - Input area with **Send** button and a **Voice** button.
- **Voice Recording** UI:
  - Simple `MediaRecorder` integration.
  - Record button toggles recording; on stop, the audio blob is sent via a new API endpoint `POST /api/messages/voice` (backend stub will be added).
  - Display a playback control for the recorded clip before sending.

---
### 4. Backend (minimal stub for voice messages)
- Add a new route `POST /api/messages/voice` in `messageRoutes.js`.
- Controller `sendVoiceMessage` will store the audio file using Multer (similar to existing image upload flow) and create a `Message` document with `messageType: 'voice'` and a `voiceUrl` field.
- Update `Message` schema to include `voiceUrl: String` (optional).

---
### 5. Integration Points
- **Home.jsx** will import `CompactProductCard` and map `featured` products.
- **CompactProductCard** will import `MessageModal` and manage its open/close state.
- **Navbar** already has a Messages link; the new modal will complement it for product‑specific chats.
- Ensure theme variables (`var(--bg)`, `var(--text-primary)`) are used so the modal respects light/dark mode.

## Open Questions
> [!WARNING]
> 1. Do you want the voice‑record feature to be optional for now (i.e., UI only) or should we implement the backend storage now?
> 2. Which icon set do you prefer for the top menu (Feather icons are used elsewhere – `FiHome`, `FiShoppingBag`, `FiShoppingCart`, `FiMessageSquare` are fine)?
> 3. Should the modal be full‑screen on mobile or a centered dialog?

## Verification Plan
- **Automated**: Run `npm run dev` and verify the Home page renders without the theory section, the top menu appears, and product cards are smaller.
- **Manual**:
  1. Click **Message** on a product → modal opens, chat loads, you can send a text.
  2. Click **Voice** → start/stop recording, playback, then send; verify the message appears in the chat.
  3. Switch theme (light/dark) → modal respects colors.
  4. Test on desktop and mobile breakpoints.

---
*All UI changes use the existing design system (CSS variables, gradients, rounded corners) to keep the premium look consistent.*
