/** Warnings from the last run, such as "Couldn't reach IDX". */
export default function Notes({ notes }: { notes: string[] | undefined }) {
    if (!notes?.length) {
        return null;
    }

    return (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
            {notes.map((n) => (
                <p key={n}>{n}</p>
            ))}
        </div>
    );
}
