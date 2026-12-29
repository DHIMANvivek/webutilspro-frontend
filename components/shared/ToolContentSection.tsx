interface FAQ {
    question: string;
    answer: string;
}

interface ToolContentProps {
    title: string;
    intro: string;
    features: {
        title: string;
        description: string;
    }[];
    howTo?: string[];
    faqs?: FAQ[];
}

export default function ToolContentSection({ title, intro, features, howTo, faqs }: ToolContentProps) {
    return (
        <section className="border-y border-line bg-surface py-12 md:py-16">
            <div className="container-custom space-y-12 md:space-y-16">
                <div>
                    <h2 className="wup-heading">{title}</h2>
                    <p className="mt-4 max-w-3xl text-base leading-7 text-muted md:text-lg md:leading-8">{intro}</p>
                    <dl className="mt-8 grid gap-x-10 gap-y-7 md:grid-cols-2">
                        {features.map((feature) => (
                            <div key={feature.title}>
                                <dt className="font-display text-lg font-semibold text-ink">{feature.title}</dt>
                                <dd className="mt-1.5 text-base leading-7 text-muted">{feature.description}</dd>
                            </div>
                        ))}
                    </dl>
                </div>

                <div className="grid gap-12 lg:grid-cols-2">
                    {howTo && (
                        <div>
                            <h2 className="wup-heading">How to use this tool</h2>
                            <ol className="mt-5 list-decimal space-y-3 pl-5 text-base leading-7 text-muted marker:font-semibold marker:text-ink">
                                {howTo.map((step) => <li key={step} className="pl-2">{step}</li>)}
                            </ol>
                        </div>
                    )}

                    {faqs && faqs.length > 0 && (
                        <div>
                            <h2 className="wup-heading">Frequently asked questions</h2>
                            <div className="mt-3 divide-y divide-line">
                                {faqs.map((faq) => (
                                    <div key={faq.question} className="py-4">
                                        <h3 className="text-base font-semibold text-ink">{faq.question}</h3>
                                        <p className="mt-1.5 text-base leading-7 text-muted">{faq.answer}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
