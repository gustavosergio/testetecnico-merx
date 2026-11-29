import { useEffect, useRef, useState } from 'react'
import { communityRequest } from './trainer'
import { displayName } from './catalog'

type Entry = { id: number; name: string; votes: number; place: number; voters: string[] }
type Ranking = { totalVotes: number; distinctPokemon: number; entries: Entry[] }
function Art({ entry }: { entry: Entry }) {
  return (
    <img
      alt=""
      loading="lazy"
      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${entry.id}.png`}
    />
  )
}
function votes(n: number) {
  return n === 1 ? '1 favorito' : n + ' favoritos'
}
function VoterDialog({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="trainer-dialog voter-dialog" aria-labelledby="voter-title" onClose={onClose}>
      <h2 id="voter-title">Quem votou em {displayName(entry.name)}</h2>
      <p>{votes(entry.votes)}</p>
      <ul className="voter-list" tabIndex={0} aria-label="Treinadores que votaram">
        {entry.voters.map((name) => <li key={name}>{name}</li>)}
      </ul>
      <form method="dialog" className="trainer-actions">
        <button autoFocus>Fechar</button>
      </form>
    </dialog>
  )
}
export default function Community({ revision = 0 }: { revision?: number }) {
  const [ranking, setRanking] = useState<Ranking | null>(null)
  const [selected, setSelected] = useState<Entry | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    setRanking(null)
    communityRequest<Ranking>('ranking?details=1', undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRanking(data)
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Não foi possível carregar o ranking.')
      })
    return () => controller.abort()
  }, [revision, attempt])
  const entries = ranking?.entries ?? []
  const podium = entries.filter(({ place }) => place <= 3)
  const rest = entries.filter(({ place }) => place > 3)
  const tiedPodium = new Set(podium.map(({ place }) => place)).size < podium.length
  function voterButton(entry: Entry) {
    return (
      <button
        className="ranking-voters"
        aria-label={`Quem votou em ${displayName(entry.name)}`}
        onClick={() => setSelected(entry)}
      >
        Quem votou
      </button>
    )
  }
  return (
    <section className="community community-stadium" aria-labelledby="community-title">
      <div className="scenery-panel stadium-ranking">
        <h2 id="community-title">Favoritos da comunidade</h2>
        <p>Os favoritos dos treinadores até o 10º lugar, incluindo os empatados.</p>
        {error ? (
          <div role="alert">
            {error}{' '}
            <button
              className="trainer-primary"
              onClick={() => setAttempt((n) => n + 1)}
            >
              Tentar novamente
            </button>
          </div>
        ) : !ranking ? (
          <p role="status">Contando votos…</p>
        ) : (
          <>
            <dl className="ranking-totals">
              <div><dt>Total de votos</dt><dd>{ranking.totalVotes}</dd></div>
              <div><dt>Pokémon diferentes</dt><dd>{ranking.distinctPokemon}</dd></div>
            </dl>
            {entries.length === 0 && (
              <p className="ranking-empty">
                O pódio espera pelo primeiro voto. Escolha seu favorito no
                catálogo!
              </p>
            )}
            {podium.length > 0 && (
              <ol className={tiedPodium ? 'community-podium tied-podium' : 'community-podium'}>
                {podium.map((entry) => (
                  <li key={entry.id} className={'podium-place place-' + entry.place}>
                    <span className="podium-number">{entry.place}º</span>
                    <div className="podium-art"><Art entry={entry} /></div>
                    <strong>{displayName(entry.name)}</strong>
                    <span className="ranking-count">{votes(entry.votes)}</span>
                    {voterButton(entry)}
                  </li>
                ))}
              </ol>
            )}
            {rest.length > 0 && (
              <ol className="ranking-rest" start={rest[0].place}>
                {rest.map((entry) => (
                  <li key={entry.id} value={entry.place}>
                    <b>{entry.place}º</b>
                    <Art entry={entry} />
                    <strong>{displayName(entry.name)}</strong>
                    <span className="ranking-count">{votes(entry.votes)}</span>
                    {voterButton(entry)}
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </div>
      {selected && <VoterDialog entry={selected} onClose={() => setSelected(null)} />}
    </section>
  )
}
