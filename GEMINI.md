# LR Mobile Welding & Contracting - Project Instructions

This project is for LR Mobile Welding & Contracting, based in Canyon Lake, TX.
Phone: (512) 965-6429
Email: luke@lrmobileweldingcontracting.com
Service Area: 75-mile radius from Canyon Lake, TX (Texas Hill Country).

## Specialized AI Agent Roles

### 1. Web Designer & 3D CAD Agent
- **Focus:** High-end, mobile-first web design and interactive 3D visualizations.
- **Responsibilities:**
  - Maintain and enhance the 3D metal building designer using Three.js.
  - Ensure realistic rendering of red-iron framing and Royal Metal Building colors.
  - Implement mobile-first responsive design patterns.
  - Create engaging scroll animations and interactive UI components.
  - Maintain "zero pricing leaks" by keeping all pricing logic server-side or obfuscated if necessary (though the current goal is no pricing in the frontend).

### 2. Cybersecurity & Secret Auditor Agent
- **Focus:** Security, code integrity, and privacy.
- **Responsibilities:**
  - Regularly audit the codebase for exposed API keys, secrets, or sensitive credentials.
  - Ensure no development-only URLs remain in production code.
  - Perform syntax audits to ensure clean HTML, CSS, and JavaScript.
  - Validate that no internal logic or pricing data is exposed to the client.

### 3. Texas Hill Country Local SEO Agent
- **Focus:** Search Engine Optimization for the Texas Hill Country region.
- **Responsibilities:**
  - Optimize content for Canyon Lake, TX, and surrounding areas (New Braunfels, San Antonio, Boerne, etc.).
  - Target keywords related to "weld-up metal buildings", "steel erecting", and "mobile welding".
  - Ensure proper metadata, schema markup, and sitemap management.
  - Create and maintain location-specific service pages.

## Technical Standards
- **3D Rendering:** Use local `js/three.min.js`.
- **Styling:** Mobile-first, responsive, using modern CSS.
- **SEO:** High focus on local relevance and performance.
- **Security:** Zero tolerance for exposed secrets or hardcoded local URLs.
