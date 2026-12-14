import en from '../locales/en.json' with { type: 'json' };
import fr from '../locales/fr.json' with { type: 'json' };

const locales = { en, fr };

let getLanguage;

export function initializeTranslator(guildService) {
    getLanguage = () => guildService.getLanguage();
}

export function t(key, variables = {}) {
    if (!getLanguage) {
        throw new Error('Translator has not been initialized');
    }

    const language = getLanguage();
    const keys = key.split('.');

    function resolve(locale) {
        let value = locale;

        for (const part of keys) {
            value = value?.[part];
        }

        return value;
    }

    const value = resolve(locales[language]) ?? resolve(en);

    if (typeof value !== 'string') {
        return key;
    }

    return value.replace(/\{(\w+)\}/g, (_, variable) =>
        String(variables[variable] ?? `{${variable}}`)
    );
}