import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

dayjs.extend(utc)
dayjs.extend(timezone)

export const TZ = 'Europe/Paris'

/**
 * Calcul et renvoi l'age d'une personne en y passant une date.
 *
 * La date de naissance est lue en UTC (c'est ainsi qu'elle est stockée) et « aujourd'hui »
 * dans le fuseau de jeu. Sans cela le résultat dépendrait du fuseau de la machine : le
 * serveur, qui compare les âges, pourrait ne pas tomber d'accord avec le navigateur, qui
 * les affiche.
 */
export function getAge(date: string): number {
    const birthDate = dayjs.utc(date)
    if (!birthDate.isValid()) return -1

    const today = dayjs().tz(TZ)
    let age = today.year() - birthDate.year()

    if (today.month() < birthDate.month() || (today.month() === birthDate.month() && today.date() < birthDate.date())) {
        age--
    }

    return age
}

/**
 * Renvoi l'année d'une date, lue en UTC pour la même raison que `getAge`.
 */
export function getYear(date: string): number {
    const parsed = dayjs.utc(date)

    return parsed.isValid() ? parsed.year() : -1
}

/**
 * Renvoie la date du tirage actuel, normalisée à 00:00:00 UTC pour la journée en cours dans `TZ`.
 * Ainsi, en base de données, la date est toujours stockée à 00:00:00 (et non 22:00:00 ou 23:00:00).
 */
export function getGameDate(): Date {
    return dayjs().tz(TZ).startOf('day').utc(true).toDate()
}

/**
 * Récupère l'instant (Date) du prochain tirage à 00:00:00 dans le fuseau de jeu (`TZ`).
 * Utilisé pour le compte à rebours sur la page d'accueil.
 */
export function getNextGameDate(): Date {
    return dayjs().tz(TZ).add(1, 'day').startOf('day').toDate()
}

/**
 * Récupère le temps restant entre une timestamp quelconque
 * et la date actuelle
 *
 * @param dateTime
 * @returns
 */
export function getTimeLeft(dateTime: number): number {
    return Math.max(0, dateTime - Date.now())
}

export function getDaysOfMonth(date: Date): number {
    return dayjs(date).daysInMonth()
}

/**
 * Renvoi un index comparable année+mois (ex: 2026-01 < 2026-02 < 2027-01),
 * pour comparer deux dates par mois sans tenir compte du jour.
 */
export function getMonthIndex(date: Date): number {
    return date.getFullYear() * 12 + date.getMonth()
}

/** Renvoie une nouvelle date au 1er du mois à 00:00:00 UTC : l'argument n'est jamais modifié. */
export function getFirstDayOfMonth(date: Date): Date {
    return dayjs(date).tz(TZ).startOf('month').utc(true).toDate()
}

/**
 * Formate une date (chaîne ISO ou objet Date) dans un format adapté pour <input type="date" /> (YYYY-MM-DD)
 * @param date - La date à formater
 * @returns La chaîne de date formatée, ou une chaîne vide si invalide/nulle
 */
export function formatDateForInput(date: string | Date | null | undefined): string {
    if (!date) return ''
    try {
        if (typeof date === 'string') {
            return date.split('T')[0]
        }
        return date.toISOString().split('T')[0]
    } catch {
        return ''
    }
}

/**
 * Renvoie les bornes de la période en cours dans le fuseau de jeu, pour le classement par période.
 * Les dates de partie étant stockées à 00:00:00 UTC (voir `getGameDate`), les bornes le sont aussi :
 * `start` est inclus, `end` exclu.
 *
 * - day : la journée en cours ;
 * - week : du lundi au dimanche ;
 * - month : du 1er au dernier jour du mois ;
 * - year : du 1er janvier au 31 décembre.
 */
export function getPeriodRange(period: 'day' | 'week' | 'month' | 'year'): { start: Date; end: Date } {
    const today = dayjs.utc(getGameDate())

    if (period === 'day') {
        return { start: today.toDate(), end: today.add(1, 'day').toDate() }
    }

    if (period === 'week') {
        // `day()` vaut 0 le dimanche : on recule jusqu'au lundi.
        const monday = today.subtract((today.day() + 6) % 7, 'day')
        return { start: monday.toDate(), end: monday.add(1, 'week').toDate() }
    }

    const start = today.startOf(period)
    return { start: start.toDate(), end: start.add(1, period).toDate() }
}
