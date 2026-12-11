import { createSlice } from '@reduxjs/toolkit';

const loaderSlice = createSlice({
  name: 'loader',
  initialState: {
    activeCount: 0,
  },
  reducers: {
    startLoading(state) {
      state.activeCount += 1;
    },
    stopLoading(state) {
      state.activeCount = Math.max(0, state.activeCount - 1);
    },
    resetLoading(state) {
      state.activeCount = 0;
    },
  },
});

export const { startLoading, stopLoading, resetLoading } = loaderSlice.actions;
export default loaderSlice.reducer;
