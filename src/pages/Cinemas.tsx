import { useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useApp } from '../state/app'
import { cinemas, halls } from '../data/seed'
import { PageFade, Footer } from '../components/Chrome'
import { IconPin } from '../components/Icons'

export default function Cinemas() {
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const { cinemaId, setCinema } = useApp()
  return (
    <PageFade>
      <div className="container page">
        <h1 className="display page__title">{t('cinemas_title')}</h1>
        <ul className="cinlist">
          {cinemas.map((c) => {
            const classes = [...new Set(halls.filter((h) => h.cinemaId === c.id).map((h) => h.hallClass))]
            return (
              <li key={c.id}>
                <button className={`cincard ${cinemaId === c.id ? 'is-on' : ''}`} onClick={() => { setCinema(c.id); nav('/') }}>
                  <IconPin width={20} height={20} />
                  <span>
                    <b>{lang === 'ar' ? c.nameAr : c.name}</b>
                    <small>{lang === 'ar' ? c.cityAr : c.city}</small>
                    <span className="cincard__tags">{classes.map((k) => <i key={k} className={`hbadge hbadge--${k}`}>{t(`hall_class_${k}`)}</i>)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <Footer />
    </PageFade>
  )
}
