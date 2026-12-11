/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('../src/assets/auth/logo-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/reset-done-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/reset-done-dark.svg', () => 'SvgMock');

import App from '../App';

test('renders correctly', async () => {
  jest.useFakeTimers();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  await ReactTestRenderer.act(async () => {
    tree.unmount();
  });
  jest.useRealTimers();
});
