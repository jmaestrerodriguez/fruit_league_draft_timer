# MTG Draft Timer

## Description
This is a regressive timer for Magic: The Gathering drafts. It is a **Progressive Web App (PWA)** that can be installed on any mobile device and works offline, making it perfect for use anywhere.

## Project Status: MVP

### Spec

- **Regressive Timer:** A configurable timer that adapts to the number of packs and picks in a draft, with variable times for each pick.
- **Dynamic Configuration:** Users can set the number of packs, picks per pack, and time decrements.
- **Default Profiles:** Includes pre-defined configuration profiles, such as the Wizards of the Coast standard, to quickly populate the form.
- **Interactive Controls:** `Start`, `Pause`, and `Reset` buttons to manage the draft flow.
- **Two-Screen UI:** An interface with a configuration screen for inputs and a timer screen for the countdown.
- **Audio Alerts:** Sound notifications for key draft moments (start of a pick, 5 seconds remaining, and end of time).
- **Offline Functionality:** The app can be installed on a mobile device and works offline thanks to its Service Worker.

### Tasks

- [ ] Implement the pick time decrement logic
- [x] Create the configuration form
- [x] Add default profiles to the form
- [ ] Implement audio alerts
- [x] Create the two-screen UI
- [ ] Manage data persistence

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