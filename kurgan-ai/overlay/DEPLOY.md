# Publishing Kurgan AI

The repository includes a Render Blueprint at the repository root. To publish it, an owner of the GitHub repository must connect the repository to Render and approve creation of the two services defined in render.yaml:

- kurgan-ai-api: FastAPI backend
- kurgan-ai-overlay: installable responsive PWA

After deployment:
1. Open the API service URL and check /health.
2. Open the static site URL, open Settings, and set the API URL to the API service URL if it is not preconfigured.
3. In the GitHub repository, open Actions and run "Sync Kurgan AI rules" manually once. The workflow also runs every six hours.
4. Check /health and confirm rules_count is greater than zero before relying on search.

The assistant cannot authorize cloud deployment, connect a hosting account, or run GitHub Actions without the repository owner's authorization. Forum access from the development environment was unavailable, so a successful forum sync has not yet been verified.

## Important platform limits

The PWA is an installable separate app window, not a true always-on-top system overlay over other apps. Android needs a native overlay app and explicit OS permission. Windows needs a desktop shell configured as always-on-top. iOS/iPadOS do not allow arbitrary third-party windows over any game; use supported multitasking or app switching.
