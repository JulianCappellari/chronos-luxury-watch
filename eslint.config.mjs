import next from 'eslint-config-next';

const config = [
   ...next,
  { ignores: ['out/**', '.next/**', 'production/**', 'public/**', 'node_modules/**'] },
];

export default config;
