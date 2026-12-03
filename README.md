# Form & Figure — Body Measurement Tracker

A small React + Vite + TypeScript portfolio project. It reads your measurement history from Google Sheets and appends new rows. It includes a body diagram with clickable measurement points, a measurement form, summary cards, and a history table.

## 1. What the app stores

The app uses the following columns. It identifies them by their header text, so you can keep your Polish headers and can reorder these columns:

| Column | Meaning | Unit |
|---|---|---|
| Date | Date of the measurement | `DD.MM.YYYY` in the sheet |
| Weight | Body weight | kg |
| Calf | Calf circumference | cm |
| Lower thigh | Lower-thigh circumference | cm |
| Upper thigh | Upper-thigh circumference | cm |
| Hips / buttocks | Hip/buttock circumference | cm |
| Waist / abdomen | Waist/abdomen circumference | cm |
| Underbust | Underbust circumference | cm |
| Bust | Bust circumference | cm |
| Upper arm | Upper-arm circumference | cm |
| Forearm | Forearm circumference | cm |

You may leave individual measurements empty. The date and at least one measurement are required for a new entry.

The reader recognizes both the English header names above and the Polish names from the original example (`data`, `waga`, `łydka`, `udo - dół`, `udo - góra`, `tyłek`, `brzuch`, `pod piersią`, `pierś`, `ramię`, `przedramię`). The first row must contain all 11 headers. The body diagram's numbered points focus the matching measurement field.

## 2. Prepare your Google Sheet

1. Create a Google spreadsheet, or open the one you want to use.
2. Rename the worksheet tab to **Measurements** (or set another name in `.env.local`).
3. Put these headers in row 1. They can be pasted as a tab-separated row:

```text
Date	Weight (kg)	Calf (cm)	Lower thigh (cm)	Upper thigh (cm)	Hips (cm)	Waist (cm)	Underbust (cm)	Bust (cm)	Upper arm (cm)	Forearm (cm)
```

4. Put your existing rows underneath the headers. For example, the sample row from the question can be entered as:

```text
19.8.2021	94	42	55	63,5	100	100	100	118	46	41
```

You can also keep your original Polish header row instead of translating it:

```text
data	waga	łydka	udo - dół	udo - góra	tyłek	brzuch	pod piersią	pierś	ramie	przedramie
```

Keep the date in day-month-year order. The app reads both `19.8.2021` and `19.08.2021`.

## 3. Create Google OAuth credentials

The app accesses the spreadsheet directly from your browser. You sign in with Google and grant the app permission to read and edit spreadsheets. There is no backend server and no service-account private key in the frontend.

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. In **APIs & Services → Library**, find and enable **Google Sheets API**.
3. Open **Google Auth Platform** and configure the app's branding and audience. For a personal project, configure it for external testing and add the Google account you will use as a test user. Console labels can change over time, but the result you need is an OAuth consent configuration for a web application.
4. Under **Data Access**, add or verify this scope: `https://www.googleapis.com/auth/spreadsheets`.
5. Under **Clients**, create an OAuth client ID with application type **Web application**.
6. Add this exact authorized JavaScript origin for local development:

```text
http://127.0.0.1:5173
```

7. Copy the OAuth **Client ID**. This is a public client identifier, not a client secret. Do not create a service-account key for this project.

The requested OAuth scope is `https://www.googleapis.com/auth/spreadsheets`. It grants spreadsheet read/write access for the signed-in account; the code in this project only calls the API for the single spreadsheet ID in `.env.local`. The Google account used in the sign-in popup must have Editor access to that spreadsheet. Review the scope carefully before authorizing it.

Official references:

- [Google Identity Services — token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
- [Google Sheets API — values.get](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/get)
- [Google Sheets API — values.append](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/append)

## 4. Configure the app

Install Node.js 20.19+ or 22.12+ and npm. Then open a terminal in this project folder.

In PowerShell:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Fill in the values:

```dotenv
VITE_GOOGLE_CLIENT_ID=YOUR_ACTUAL_CLIENT_ID.apps.googleusercontent.com
VITE_GOOGLE_SPREADSHEET_ID=YOUR_ACTUAL_SPREADSHEET_ID
VITE_GOOGLE_SHEET_NAME=Measurements
```

To get the spreadsheet ID, open the spreadsheet URL. It is the text between `/d/` and `/edit`:

```text
https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_IS_HERE/edit
```

Save `.env.local`. Do not commit this local file to a public Git repository. The OAuth client ID and spreadsheet ID are not passwords, but the `.env.local` file is kept out of Git by `.gitignore` so local configuration does not accidentally get shared.

## 5. Install, run, test, build

Run these commands from the project directory:

```powershell
npm install
npm run dev
```

Open the local address printed by Vite. With the provided configuration it should be:

```text
http://127.0.0.1:5173
```

Click **Connect Google Sheets**, choose the account that can edit your spreadsheet, and approve access. The app will load the rows from your `Measurements` tab.

To run tests:

```powershell
npm test
```

To run tests in watch mode:

```powershell
npm run test:watch
```

To check TypeScript and create a production build:

```powershell
npm run build
```

The production files are written to `dist/`.

## 6. Important notes

- The app only communicates with the spreadsheet after you press **Connect Google Sheets**.
- The Google access token is kept in React memory only; it is not written to local storage. After refreshing the page, connect again. Access tokens also expire, so reconnect if Google rejects a request.
- Your measurement values are sent directly from the browser to the Google Sheets API. This project does not send them to a separate application server.
- Keep the spreadsheet private and share it only with accounts you trust. Anyone who has permission to edit the spreadsheet can change the stored measurements.
- For a public portfolio deployment, add the deployed website's origin to the OAuth client's authorized JavaScript origins and review Google's OAuth consent / verification requirements for the audience you plan to support. Do not publish a personal measurement sheet just to make a demo work.
- `Jest` is used for tests. Vite handles development and production bundling; Jest is a separate test runner.
