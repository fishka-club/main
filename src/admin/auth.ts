// Вход администратора. Вынесено отдельно, чтобы firebase/auth попадал только в админку, а не в публичную часть сайта.
import { getAuth } from 'firebase/auth'
import { app } from '../firebase'

export const auth = app ? getAuth(app) : null
