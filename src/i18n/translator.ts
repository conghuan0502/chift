import type { useTranslations } from 'next-intl';

/** The translate function, for code that is not a component. */
export type Translator = ReturnType<typeof useTranslations<never>>;
