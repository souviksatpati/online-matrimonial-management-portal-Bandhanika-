# Unrequested Visible Changes Audit (Part 2)

Compared `git diff 8414198..dfc2cad` across Landing Page, `/login`, `/admin/login`, Dashboard, Profile Wizard, and Admin Panel:

| Page | What Changed | When | Keep or Revert |
| --- | --- | --- | --- |
| `/login` (`SignInCard.tsx`) | Removed the two required consent checkboxes (`Terms of Service`, `Privacy Notice`), added `"By continuing you agree..."` paragraph, enabled `"Continue with Google"` without ticking checkboxes, added `?welcome=google` screen | `dfc2cad` | **REVERT** to protected `/login` layout (keep `{ identifier, password }` & `returnTo` fixes) |
| Landing Page (`LandingPage.tsx`) | No visible changes | — | Keep as-is |
| `/admin/login` (`AdminLoginPage.tsx`) | No visible changes | — | Keep as-is |
| Dashboard (`DashboardPage.tsx`) | Added optional `?setupPassword=1` modal only after first Google sign-up (`TASKS_SPEED_AUTH.md` B3) | `dfc2cad` | Keep (requested in B3) |
| Details Wizard (`ProfileWizard.tsx`) | No visible changes | — | Keep as-is |
| Admin Panel (`AdminLayout.tsx`) | Removed spinner in favor of `HeartLoader` | `8414198` | Keep (requested in Part E) |
