/** Shown when the Python screener hasn't produced any results yet. */
export default function NoData() {
    return (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
            <h2 className="text-xl font-bold">No screening results yet</h2>
            <p className="mt-2">
                The website shows what the daily screener finds. Run{' '}
                <b>run_now.bat</b> (Windows) or{' '}
                <b>.venv/bin/python run_daily.py</b> (Ubuntu) in the project
                folder once (it takes 5 to 10 minutes), then reload this page.
                On Windows it then updates by itself every weekday at 18:00.
            </p>
        </div>
    );
}
