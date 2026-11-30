# QMS Preview

A web preview of the **QMS v2** Flutter app (`flutter-qms-v2`, GetX + Material 2), written in plain HTML, CSS and JS. The app covers factory quality control in four modules: **Field** (shift tasks with revisions and incidents), **Panel** (sensory evaluation), **Incoming** (raw material, packaging and lab checks) and **Finish Goods** (SPE / SI EMKL checks). It also has an **Inbox**, **FAQ** and **Browse History**.

All data is fake and stays in this browser's `localStorage` under the `qms.` prefix. Nothing is sent to a server.

## Run it

```bash
npx serve .
```

Or open `index.html` straight from disk. On a desktop the app shows inside a phone frame, with a demo guide beside it (accounts, a short walkthrough, reset). On a phone or a narrow or short window the app fills the screen, and the same guide opens from the **Demo** tab on the left edge. Click an account in the guide to fill the login form; inside a module it copies the username instead.

## Demo accounts

Every account uses the password `demo`. On the landing page, pick the module first, then sign in.

| Username | Role | Sees |
| -------- | ---- | ---- |
| `qcs` | QC Field Supervisor (QCS) | Field: start a shift (can edit the date for backdated input), Browse Field, Inbox |
| `qcf` | QC Field (QCF) | Field: start a shift only; no Browse menu, date is locked |
| `panel` | Panel preparator (PS) | Panel: preparation, sensory evaluation, Browse Panel |
| `incoming` | QC Incoming | Incoming RM / PM / Lab checks, Browse Incoming |
| `fg` | QC Finish Goods | Finish Goods SPE checks, Browse Finish Goods |

The Inbox (mail icon on the landing page) accepts any account.

## Walkthrough

1. **Field.** Tap **Field** and sign in as `qcs`.
   1. Open **Start Field**, pick a **Produk** (Line → Product), then a **Shift**. Only shifts within ±30 min of the date are listed.
   2. Tap **Create** and confirm. Enter a total for the multitask "Cek Organoleptik" step.
   3. In **QC Field Menu → Activity**, open a task and press **Input**. Enter one weight outside 49–52 to see *Out of Standards*. **CALC** shows the average.
   4. Submit and add an out-of-standard note. **Revision (1)** now appears in the menu; open it to revise the task.
   5. Try **Pass** (a note is required) and **Incident**. Create a Six Big Loses incident first, then pick it.
   6. **Summary / End** opens the tabs (Finished / Revision 1 / Revision 2 / Incident / Missed). The blue FAB has **Info** and **End Shift**. Ending the shift uploads it into **Browse Field**.
2. **Panel.** Sign in as `panel` and open **Start Panel → Add Panelis**. Fill Line / Shift / Product / Kodifikasi.
   1. Use the ⋮ menu to switch between Add Product, Duplicate Panelis and Delete Panelis.
   2. Tap **Start Panel**. On a panelis card, sign in (any demo account) or tap **Skip ⏩** and type a name.
   3. Rate a product with the radio specs, then **UPLOAD SENSORY EVALUATION**.
3. **Incoming.** Sign in as `incoming`, open **Start Incoming** and choose a PO.
   1. Run **Check Truck** and **Check Physique Material**. You can also tap **P A S S** with a reason.
   2. **Submit** asks for Approve / Reject and then a reason.
   3. Switch the dropdown to **Packaging Material** to see the AQL Critical / Major / Minor decision. Switch to **Lab** to pick an AQL Sampling, generate samples and judge each one.
   4. The gold FAB creates a visitor without a PO from the gate.
4. **Finish Goods.** Sign in as `fg` and open an SPE.
   1. Check the truck, then a material: fill the physique form and judge Sample 1–3.
   2. Submit with a final decision.
5. **Browse** (on each module's home) has a filter drawer (keyword, date range, material type, status) and *Show More / Show Less* on each card.

Edge cases you can try:
- Sign in with the wrong module (for example `fg` on Field). You get *Login gagal*.
- On Start Field, tap **Create** without a product or shift: *Harap mengisi seluruh data!*
- As `qcs`, set the date 10+ minutes in the past for the backdated flow (every task is active and you get the *Backdated* emblem). A future date is rejected.
- Tap a task outside its time window: *Task dapat dikerjakan pada pukul: …*
- Press back on Home, QC Field Menu, Sensory Evaluation or Incoming / Finish Goods main. A confirmation stops you leaving, like the app's PopScope.
- Reload the page in the middle of a shift. The landing page takes you back to the running module (`onGoingModule`).
- **Reset demo data** in the side panel restores everything.

## How it maps to the Flutter app

| Flutter (`lib/`) | Preview (`js/`) |
| ---------------- | --------------- |
| `core/constants/app_colors.dart`, `MainService.themePalette` | `css/tokens.css` (`[data-mod]` themes) |
| `core/manager/session.dart` | `core/store.js` (`Persist`, `Session`, `SessionCode`) |
| `navigation/routes.dart`, `pages.dart`, `AuthMiddleware`, `MainService` | `core/router.js` |
| `core/function/{date,docno,tools}.dart` | `core/util.js` |
| `core/providers/*`, `modules/*/data/providers`, sqflite DB helpers | `core/db.js` + `data/seed.js` |
| `core/widgets/dialog/cdialog.dart` | `components/dialog.js` |
| `core/widgets/snackbar/csnackbar.dart` | `components/snackbar.js` |
| `core/widgets/listdata` (listdatamulti, baselist), endDrawer, PopupMenu | `components/listdata.js` |
| `core/widgets/form/*`, `ActivityDetailType1..11` | `components/form.js` |
| `incoming/function/title_and_data.dart`, `submitButton` | `components/checkform.js` |
| `modules/landing`, `login`, `home`, `inbox(_detail)`, `faq` | `screens/landing.js`, `login.js`, `home.js`, `inbox.js`, `faq.js` |
| `field/pages/access_field`, `preview_task`, `menu_field` | `screens/field.js` |
| `field/pages/menu_activity`, `menu_activity_detail` | `screens/activity.js` |
| `field/pages/menu_finished`, `menu_incident`, `menu_incident_detail` | `screens/finished.js` |
| `modules/panel/pages/*` | `screens/panel.js` |
| `modules/incoming/pages/*` | `screens/incoming.js` |
| `modules/finished_goods/pages/*` | `screens/finish_goods.js` |
| `modules/browse_history` | `screens/browse_history.js` |

## Differences from the real app

- **Fake backend:**
  - Every API call is simulated with a 300–900 ms delay.
  - Passwords are not hashed.
  - The device/server time check, token expiry, data sync, re-upload and attachment upload always succeed.
- **Other Lottie animations** are replaced by static images (`final_inspection.png`, `choco_group.png`, `pro_doc.png`) or the app's GIFs.
- **Camera / gallery:**
  - The *Pick Image* dialog opens a browser file input (`capture` on mobile).
  - Photos are shrunk to small JPEGs and kept in localStorage.
- **Juklak / FAQ PDFs** are not shipped. Confirming a download shows a snackbar.
- **Skipped entirely:**
  - The update check, **Download** page and **Account** page.
  - The IT **Data Center** mode of Field (plants named `IT*` / `HODM`).
  - Runtime permissions and the local `.db` export.
  - **Extract** only shows a snackbar.
- **Verification:**
  - The app runs with `AUTO_VERIFY = true`, so the QCS superior-verification login is not reproduced.
  - Submitted tasks count as verified straight away. The "unverified tasks" warning therefore never appears.
- **Field task schedule:**
  - Tasks are generated from a small fictional template set: hourly windows, any-time tasks (`?`) and one multitask.
  - Missed tasks are the unfinished ones whose window has passed.
- **QR code and Send Mail** (panelis login / product) show a placeholder QR and do not send email.
- **Panel history** cannot be continued or verified from Browse; it is view only.
- **Incoming "Harap melakukan pengecekan AQL Weak terlebih dahulu"** is not enforced: Normal sampling can be chosen directly.
- **Back navigation:**
  - The phone frame has an Android-style navigation bar with a **back button** (◁). `Esc` does the same. It closes the topmost menu, dialog, picker or drawer first, then goes back a page, including the PopScope confirmations. On a real phone-sized screen the bar hides and the browser/OS back is used.
  - A back arrow was also added to app bars where Flutter relies only on the system back button, such as the module pages and the Incoming / Finish Goods main lists.
- **Landing animation:** the app plays the Lottie animation `93792-isometric-delivery-box.json` on the landing page. Lottie needs a JS player, which the preview rules don't allow, so a GIF export of the same animation (`assets/isometric_delivery_box.gif`) plays instead. The Mayora logo appears on the login page, as in the app.
- **Branding and data:** branding images come from the app's `assets/`. All people, plants, vendors, POs, SPEs and products are made up. The app's API keys and endpoints are not used.
