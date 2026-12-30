const dateTime = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

/** Date ISO de l'API, affichée à l'heure du navigateur. */
export const formatDate = (iso: string) => dateTime.format(new Date(iso))

/** Valeur d'un champ datetime-local (heure locale, sans fuseau), convertie en ISO pour l'API. */
export const toIso = (localValue: string) => new Date(localValue).toISOString()

/** Demain à l'heure donnée, au format attendu par un champ datetime-local. */
export function tomorrowAt(hour: number): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  const two = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(hour)}:00`
}
