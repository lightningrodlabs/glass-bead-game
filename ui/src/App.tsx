import React from 'react'
import { BrowserRouter, MemoryRouter, Route, Switch } from 'react-router-dom'
import styles from '@styles/App.module.scss'
import HomePage from '@pages/HomePage'
import GamePage from '@pages/GamePage'

const Routes = (): JSX.Element => (
    <Switch>
        <Route path='/' exact component={HomePage} />
        <Route path='/game/:gameId' component={GamePage} />
    </Switch>
)

/**
 * `initialPath` is set when Moss opens one game as an asset: that view starts on the game
 * and keeps its navigation in memory, apart from the iframe's URL.
 */
const App = (props: { initialPath?: string }): JSX.Element => {
    return (
        <div className={styles.wrapper}>
            {props.initialPath ? (
                <MemoryRouter initialEntries={[props.initialPath]}>
                    <Routes />
                </MemoryRouter>
            ) : (
                <BrowserRouter>
                    <Routes />
                </BrowserRouter>
            )}
        </div>
    )
}

export default App
