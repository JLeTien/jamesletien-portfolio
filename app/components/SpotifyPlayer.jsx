'use client'

import { useEffect, useRef } from 'react'
import { preconnect } from 'react-dom'

// Spotify's player for one song, episode or playlist (`uri`, as spotify:track:…), made through Spotify's iFrame API
// so the page can start and stop it: it plays while `playing` is true and pauses when it turns false. Visitors signed
// in to Spotify hear the whole song, others a preview.
// To be quick, it can be made before it's wanted (out of sight, with `playing` false): the player loads in the
// background, and starts the moment it's asked to.
// `onPlay` hears whether it's really playing (true) or paused (false), however it was started or stopped.

// Spotify's script, loaded once, the first time a player is made; it hands over the API when it's ready.
let api
const spotifyApi = () => api ??= new Promise((resolve) => {
    window.onSpotifyIframeApiReady = resolve
    const script = document.createElement('script')
    script.src = 'https://open.spotify.com/embed/iframe-api/v1'
    script.async = true
    document.body.appendChild(script)
})

// Get a connection to Spotify going early, so a player opens faster when it's asked for.
export const warmSpotify = () => {
    preconnect('https://open.spotify.com')
    preconnect('https://embed-cdn.spotifycdn.com')
}

// Start, carry on or pause the player to match what's wanted (`s.playing`), once it's ready.
const apply = (s, controller) => {
    if (!controller || !s.ready) return
    if (s.playing && !s.started) { controller.play(); s.started = true }
    else if (s.playing) controller.resume()
    else if (s.started) controller.pause()
}

const SpotifyPlayer = ({ uri, title, playing = false, height = 80, onPlay }) => {
    const box = useRef(null)
    const player = useRef(null)
    const state = useRef({ ready: false, started: false, playing })
    const heard = useRef(onPlay)
    useEffect(() => { heard.current = onPlay })

    useEffect(() => {
        state.current.playing = playing
        apply(state.current, player.current)
    }, [playing])

    useEffect(() => {
        let gone = false
        const s = state.current
        spotifyApi().then((IFrameAPI) => {
            if (gone || !box.current) return
            const spot = document.createElement('div')
            box.current.replaceChildren(spot)
            IFrameAPI.createController(spot, { uri, width: '100%', height }, (controller) => {
                if (gone) return controller.destroy()
                player.current = controller
                box.current?.querySelector('iframe')?.setAttribute('title', title)
                controller.addListener('ready', () => { s.ready = true; apply(s, controller) })
                controller.addListener('playback_update', ({ data }) => heard.current?.(!data.isPaused))
            })
        })
        return () => {
            gone = true
            player.current?.destroy()
            player.current = null
            s.ready = false
            s.started = false
            heard.current?.(false)
        }
    }, [uri, height, title])

    return <div ref={box} className='overflow-hidden rounded-xl' style={{ height }}/>
}

export default SpotifyPlayer
