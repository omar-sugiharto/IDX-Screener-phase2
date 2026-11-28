import { Head } from '@inertiajs/react';
import {
    CHEAP_SCORE,
    PROFITABLE_ROE,
    STRONG_REPORT_CARD,
    WEAK_REPORT_CARD,
    num,
} from '@/lib/screener';
import type { ScreenerPageProps } from '@/types/screener';

const SECTIONS = [
    ['basic-checks', 'Basic checks'],
    ['ranking', 'How the ranking works'],
    ['cheap', 'Cheap'],
    ['healthy', 'Healthy'],
    ['report-card', 'Report card (Piotroski)'],
    ['debt-test', 'Debt test (Altman Z)'],
    ['accounts-check', 'Accounts check (Beneish M)'],
    ['new-shares', 'New shares (dilution)'],
    ['why-this-method', 'Why this method, and its limits'],
    ['sources', 'Sources'],
] as const;

function Section({
    id,
    title,
    children,
}: {
    id: string;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section
            id={id}
            className="scroll-mt-4 rounded-xl border border-slate-200 bg-white p-4"
        >
            <h2 className="mb-2 text-lg font-bold">{title}</h2>
            <div className="space-y-2 text-sm leading-relaxed">{children}</div>
        </section>
    );
}

function Formula({ children }: { children: React.ReactNode }) {
    return (
        <p className="rounded-md bg-slate-50 px-3 py-2 font-mono text-[13px] ring-1 ring-slate-200">
            {children}
        </p>
    );
}

export default function Method({ meta }: ScreenerPageProps) {
    const t = meta.thresholds ?? {};
    const w = t.weights ?? { value: 0.4, quality: 0.3, fscore: 0.2 };
    const minValue = (t.min_avg_value_idr ?? 10_000_000_000) / 1e9;
    const pctOf = (x: number) => `${num(x * 100, 0)}%`;

    return (
        <>
            <Head title="How we score" />
            <h1 className="text-xl font-bold">How we score</h1>
            <p className="mt-1 mb-4 max-w-3xl text-sm text-slate-600">
                Every stock goes through the same fixed rules each weekday
                evening. Nothing is predicted and no AI is used: the rules below
                are the whole method. They are a blend of published research,
                not one investor's system.
            </p>

            <nav
                aria-label="Contents"
                className="mb-4 flex flex-wrap gap-1.5 text-sm"
            >
                {SECTIONS.map(([id, title]) => (
                    <a
                        key={id}
                        href={`#${id}`}
                        className="rounded-md bg-white px-2 py-1 text-blue-700 ring-1 ring-slate-200 hover:ring-blue-400"
                    >
                        {title}
                    </a>
                ))}
            </nav>

            <div className="space-y-4">
                <Section id="basic-checks" title="Basic checks">
                    <p>
                        A stock is only ranked if you can actually buy and sell
                        it without trouble. All of these must hold:
                    </p>
                    <ul className="list-disc pl-5">
                        <li>
                            Average money traded per day over the last 20
                            trading days is at least Rp {num(minValue, 0)}{' '}
                            billion.
                        </li>
                        <li>Price is at least Rp {t.min_price ?? 50}.</li>
                        <li>
                            Not on the special-watch board (
                            {(t.exclude_boards ?? ['Pemantauan Khusus']).join(
                                ', ',
                            )}
                            ).
                        </li>
                        <li>It traded on the latest trading day.</li>
                        {(t.exclude_distress ?? true) && (
                            <li>
                                It is not in the danger zone of the{' '}
                                <a
                                    href="#debt-test"
                                    className="text-blue-700 underline"
                                >
                                    debt test
                                </a>
                                .
                            </li>
                        )}
                    </ul>
                    <p className="text-slate-600">
                        Why: this is our own practical rule, not from research.
                        Thinly traded stocks are easy to push around and hard to
                        sell.
                    </p>
                </Section>

                <Section id="ranking" title="How the ranking works">
                    <p>
                        Each part is a{' '}
                        <b>rank from 0 to 100 among today's ranked stocks</b>:
                        70 means it beats 70% of them on that measure. The
                        typical stock is therefore always around 50.
                    </p>
                    <Formula>
                        score = {pctOf(w.value)} × Cheap + {pctOf(w.quality)} ×
                        Healthy + {pctOf(w.fscore)} × Report card
                        {'  '}− {t.dilution_penalty ?? 10} if it issued more
                        than {pctOf(t.dilution_threshold ?? 0.02)} new shares
                    </Formula>
                    <p>
                        If a part is missing (for example banks have no report
                        card), the other parts are weighted up to fill the gap.
                        A stock needs a Cheap score to be ranked. Value has the
                        largest weight because it was the strongest factor on
                        IDX (see{' '}
                        <a
                            href="#why-this-method"
                            className="text-blue-700 underline"
                        >
                            why
                        </a>
                        ).
                    </p>
                    <p>
                        Verdict words on the site: <b>cheap</b> = Cheap score{' '}
                        {CHEAP_SCORE} or more; <b>healthy</b> = profit on equity
                        above {pctOf(PROFITABLE_ROE)} and report card above{' '}
                        {num(WEAK_REPORT_CARD * 9, 0)} of 9; a <b>strong</b>{' '}
                        report card is {num(STRONG_REPORT_CARD * 9, 0)} of 9 or
                        more. These cut-offs are first guesses and may change.
                    </p>
                </Section>

                <Section id="cheap" title="Cheap">
                    <p>
                        Three ways of comparing the price with what the company
                        earns, owns and pays out, from the latest yearly report:
                    </p>
                    <Formula>
                        profit ÷ market value (shown as "years to earn back
                        price" = market value ÷ profit)
                    </Formula>
                    <Formula>
                        equity (what it owns minus debts) ÷ market value (shown
                        as "price per Rp 1 it owns")
                    </Formula>
                    <Formula>dividends paid last year ÷ market value</Formula>
                    <p>
                        Each is ranked 0-100; the Cheap score is their average
                        (at least two are needed). The Dividend bar is the
                        dividend rank on its own.
                    </p>
                    <p className="text-slate-600">
                        Market value = today's price × shares. Companies that
                        report in US dollars (several coal and mining firms) are
                        converted to rupiah at today's exchange rate first.
                    </p>
                </Section>

                <Section id="healthy" title="Healthy">
                    <Formula>
                        gross profit ÷ total assets{'   '}and{'   '}net profit ÷
                        equity (ROE)
                    </Formula>
                    <p>
                        Each is ranked 0-100 among non-financial companies;
                        Healthy is the average. Banks and finance companies are
                        ranked only against each other, on ROE and net profit ÷
                        assets (ROA), because gross profit means little for a
                        bank.
                    </p>
                </Section>

                <Section
                    id="report-card"
                    title="Report card (Piotroski F-score)"
                >
                    <p>
                        Nine yes/no checks comparing the latest year with the
                        year before. Shown as passed out of checked (at least 6
                        must be checkable):
                    </p>
                    <ol className="list-decimal pl-5">
                        <li>Made a profit</li>
                        <li>
                            Business brought in cash (operating cash flow above
                            zero)
                        </li>
                        <li>Profit on assets went up</li>
                        <li>
                            Cash from the business is larger than the profit
                            (profit is backed by cash)
                        </li>
                        <li>Long-term debt ÷ assets did not go up</li>
                        <li>
                            Current assets ÷ current liabilities went up (easier
                            to pay this year's bills)
                        </li>
                        <li>No new shares issued</li>
                        <li>Gross margin went up</li>
                        <li>Sales ÷ assets went up</li>
                    </ol>
                    <p className="text-slate-600">
                        Not used for banks and finance companies: the checks
                        were designed for ordinary businesses.
                    </p>
                </Section>

                <Section id="debt-test" title="Debt test (Altman Z-score)">
                    <Formula>
                        Z = 1.2 × working capital/assets + 1.4 × retained
                        earnings/assets + 3.3 × operating profit/assets + 0.6 ×
                        market value/liabilities + 1.0 × sales/assets
                    </Formula>
                    <p>
                        <b className="text-green-700">Safe</b>: 2.99 or more.{' '}
                        <b className="text-amber-700">In between</b>: 1.81 to
                        2.99. <b className="text-red-700">Danger</b>: below
                        1.81: companies with numbers like this have often
                        struggled to pay their debts.{' '}
                        {(t.exclude_distress ?? true)
                            ? 'Danger-zone stocks are left off the ranked list.'
                            : ''}
                    </p>
                    <p className="text-slate-600">
                        Not used for banks: their balance sheets are mostly debt
                        by design.
                    </p>
                </Section>

                <Section
                    id="accounts-check"
                    title="Accounts check (Beneish M-score)"
                >
                    <p>
                        An eight-part formula that looks for accounting patterns
                        (fast-growing receivables, falling margins, profits not
                        backed by cash, and so on) often seen in companies that
                        later had to correct their earnings. A result above{' '}
                        <b>−1.78</b> gives an "Accounts" warning. It is a reason
                        to read the reports carefully, not proof of anything.
                    </p>
                </Section>

                <Section id="new-shares" title="New shares (dilution)">
                    <p>
                        If the number of shares grew by more than{' '}
                        {pctOf(t.dilution_threshold ?? 0.02)} in a year, each
                        existing share owns a smaller slice of the company. The
                        stock gets a "New shares" warning and{' '}
                        {t.dilution_penalty ?? 10} points off its score.
                    </p>
                </Section>

                <Section
                    id="why-this-method"
                    title="Why this method, and its limits"
                >
                    <p>
                        <b>Why value first:</b> a study of 152 stock
                        characteristics on the Indonesia Stock Exchange over
                        1991-2022 found value (cheap compared with earnings and
                        assets) to be the strongest and most reliable factor.
                        Quality (profitable companies) also helped, mainly for
                        non-Sharia stocks. Short-term price momentum, accruals
                        and "low-risk" stocks did not show a reliable effect,
                        and price-prediction models on IDX do about as well as a
                        coin flip. So the site ranks on value and quality and
                        does not try to predict prices.
                    </p>
                    <p>
                        <b>Limits and possible biases:</b>
                    </p>
                    <ul className="list-disc pl-5">
                        <li>
                            Yearly reports only: a company's last report can be
                            up to a year old.
                        </li>
                        <li>
                            Data comes free from Yahoo Finance and can be late,
                            missing or wrong.
                        </li>
                        <li>
                            Scores are relative to today's list: a 90 means
                            "cheaper than most of today's list", not "cheap in
                            absolute terms".
                        </li>
                        <li>
                            Value stocks can stay cheap for a long time, and
                            some are cheap for a good reason.
                        </li>
                        <li>
                            Banks and finance companies use different measures,
                            so their scores are less comparable with other
                            stocks.
                        </li>
                        <li>
                            The verdict cut-offs (cheap, healthy, weak/strong
                            report card) are first guesses.
                        </li>
                        <li>
                            The research behind the method looks at many stocks
                            over many years; it says little about any single
                            stock.
                        </li>
                        <li>
                            This is a starting point for your own homework, not
                            advice to buy or sell.
                        </li>
                    </ul>
                </Section>

                <Section id="sources" title="Sources">
                    <ul className="list-disc pl-5">
                        <li>
                            Graham, B. & Dodd, D. (1934).{' '}
                            <i>Security Analysis</i>. The idea of buying below
                            what a company earns and owns.
                        </li>
                        <li>
                            Fama, E. & French, K. (1992). "The Cross-Section of
                            Expected Stock Returns". <i>Journal of Finance</i>.
                            Book-to-market as a value measure.
                        </li>
                        <li>
                            Novy-Marx, R. (2013). "The Other Side of Value: The
                            Gross Profitability Premium".{' '}
                            <i>Journal of Financial Economics</i>. Gross profit
                            ÷ assets.
                        </li>
                        <li>
                            Greenblatt, J. (2005).{' '}
                            <i>The Little Book That Beats the Market</i>.
                            Combining cheap and profitable.
                        </li>
                        <li>
                            Piotroski, J. (2000). "Value Investing: The Use of
                            Historical Financial Statement Information to
                            Separate Winners from Losers".{' '}
                            <i>Journal of Accounting Research</i>.
                        </li>
                        <li>
                            Altman, E. (1968). "Financial Ratios, Discriminant
                            Analysis and the Prediction of Corporate
                            Bankruptcy". <i>Journal of Finance</i>.
                        </li>
                        <li>
                            Beneish, M. (1999). "The Detection of Earnings
                            Manipulation". <i>Financial Analysts Journal</i>.
                        </li>
                        <li>
                            IDX study of 152 stock characteristics, 1991-2022
                            (full reference to be added).
                        </li>
                    </ul>
                </Section>
            </div>
        </>
    );
}
