interface HelpDisclosureProps {
  text: string;
  label?: string;
}

/**
 * Ajuda persistente e acessível por teclado — `<details>` nativo em vez de
 * tooltip customizado (WCAG 3.2.6: mesmo componente em toda ocorrência do campo).
 */
export function HelpDisclosure({ text, label = "Ajuda" }: HelpDisclosureProps) {
  return (
    <details className="relative inline-block align-middle [&_summary::-webkit-details-marker]:hidden">
      <summary
        aria-label={label}
        className="inline-flex size-4 cursor-pointer list-none items-center justify-center rounded-full border border-gray-300 text-[10px] font-semibold leading-none text-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:border-stroke-dark dark:text-gray-400"
      >
        ⓘ
      </summary>
      <p
        role="tooltip"
        className="absolute left-0 top-5 z-20 w-56 rounded-lg border border-gray-200 bg-white p-2.5 text-theme-xs text-gray-600 shadow-lg dark:border-stroke-dark dark:bg-gray-900 dark:text-gray-300"
      >
        {text}
      </p>
    </details>
  );
}
