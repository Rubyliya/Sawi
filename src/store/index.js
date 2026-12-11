import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { setLoaderCallbacks } from '../services/api/Client';
import authReducer from './authSlice';
import alertReducer from './alertSlice';
import loaderReducer, { startLoading, stopLoading } from './loaderSlice';

export function createAppStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      alert: alertReducer,
      loader: loaderReducer,
    },
  });
}

export const store = createAppStore();
setLoaderCallbacks?.({
  start: () => store.dispatch(startLoading()),
  stop: () => store.dispatch(stopLoading()),
});
export const useAppDispatch = useDispatch;
export const useAppSelector = useSelector;
