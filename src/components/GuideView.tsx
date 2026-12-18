import { ArrowLeft } from 'lucide-react';

interface GuideViewProps {
  onBack: () => void;
  onAddTrip: () => void;
}

export function GuideView({ onBack, onAddTrip }: GuideViewProps) {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>
      </div>

      <article className="space-y-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#131A26]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            How Fog Mode works
          </h1>
          <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Fog Mode is a static React web app built for commuters taking two
            trains home. All train-status calls live in one file so the demo
            runs locally now and can later connect to AWS API Gateway, Lambda,
            and DynamoDB.
          </p>
        </div>

        <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Connection status logic
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            We compute your ready-to-board time as{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              Leg 1 expected arrival + transfer buffer
            </code>
            , then subtract that from Leg 2&apos;s scheduled departure to get
            your margin.
          </p>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <strong>Safe:</strong> Margin is 10 minutes or more.
            </li>
            <li>
              <strong>Tight:</strong> Margin is between 0 and 9 minutes.
            </li>
            <li>
              <strong>At risk:</strong> Expected arrival plus buffer is later
              than Leg 2 departure (margin is negative). Shows the next
              catchable train.
            </li>
            <li>
              <strong>Unknown:</strong> Status data is missing or older than 10
              minutes. Never defaults to Safe.
            </li>
          </ul>
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Where to plug in real train data
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Every data and persistence call is isolated inside{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              src/services/trainService.ts
            </code>
            :
          </p>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <code className="font-mono text-xs">getTrainStatus(trainId)</code>{' '}
              — swap mock lookup for a live API Gateway endpoint returning delay
              minutes, platform, and update timestamp.
            </li>
            <li>
              <code className="font-mono text-xs">
                getAlternativeServices(trip, evaluation)
              </code>{' '}
              — point to your live departures endpoint for onward services.
            </li>
            <li>
              <code className="font-mono text-xs">
                listSavedTrips / saveTrip / deleteTrip
              </code>{' '}
              — currently stored in <code className="font-mono text-xs">localStorage</code>{' '}
              under a generated local user ID; ready to swap for DynamoDB.
            </li>
            <li>
              <code className="font-mono text-xs">notifyIfStatusChanged</code> —
              only fires when the status changes, ready to trigger email alerts
              from Lambda + Amazon SES.
            </li>
          </ul>
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Run locally and deploy
          </h2>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:bg-[#0B0F17]">
{`npm install
npm run dev      # local development server
npm run build    # static bundle in dist/ for AWS Amplify Hosting`}
          </pre>
        </section>

        <div className="pt-2">
          <button
            type="button"
            onClick={onAddTrip}
            className="min-h-[48px] rounded-xl bg-blue-800 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-900 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Try the sample trip
          </button>
        </div>
      </article>
    </main>
  );
}
