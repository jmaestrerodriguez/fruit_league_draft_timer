# MTG Draft Timer

## Description
This is a customizable draft timer for Magic: The Gathering drafts. It is a **Progressive Web App (PWA)** that can be installed on any mobile device and works offline, making it perfect for use anywhere.

## Project Status: Protoype

### Spec

- **Two-Screen UI:** An interface with a configuration screen for inputs and a timer screen for the countdown.
- **Dynamic Configuration:** Users can set a base draft profile and make fine-tune adjustments.
- **Default Profiles:** Includes pre-defined configuration profiles, to quickly populate the config form.
- **Interactive Controls:** `Start`, `Pause`, `Resume`, and `Previous` and `Next` pack/pick/phase control buttons to manage the draft flow.
- **Audio Alerts:** Sound notifications for key draft moments: alert when each phase ends, and 10/5-seconds-left warnings for card selection and deck review.

### Tasks

- **Installable PWA with Offline Functionality:** The app can be installed on a mobile device and works offline thanks to its Service Worker.

---

## For Developers

### Tech Stack
- **Frontend:** HTML, CSS, JavaScript (Vanilla JS).
- **PWA:** Workbox-CLI.
- **Deployment:** Vercel.

### How to Run the Project Locally
Follow these steps to launch the timer on your computer:

1.  **Clone the repository** to your machine.
2.  **Install the development dependencies** for the project:
    ```bash
    npm install
    ```
3.  **Run the project** with a single command:
    ```bash
    npm run start
    ```
    This command builds the PWA, generates the service worker, and launches a local server at `http://localhost:8000`.

### Deployment Process
The project is configured for continuous deployment on Vercel. Every `push` to the `main` branch automatically deploys a new version of the application.