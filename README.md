# SOC Drill Mobile

Phone-friendly study site: quiz, interview flashcards, lessons, and spaced repetition. Static files only, works offline after the first visit, and saves progress in your own browser (nothing is sent anywhere).

## Put it online (GitHub Pages)
1. Create a new public repo, for example `soc-drill-mobile`, and upload all files in this folder.
2. Repo **Settings > Pages**: Source = **Deploy from a branch**, Branch = `main`, folder = `/ (root)`. Save.
3. After a minute your site is at `https://<your-username>.github.io/soc-drill-mobile/`.
4. Open it on your phone, then use the browser menu: **Add to Home Screen**.

## Update the questions
Edit `quizbank.py` and `lessons.py` in the desktop SOC Drill app, then run:
    python export_data.py ../soc-drill
and upload the new `data.js`.

Progress is per device and browser. Clearing site data erases it.
