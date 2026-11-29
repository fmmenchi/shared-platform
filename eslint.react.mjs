import reactConfig from '@fmmenchi/eslint-config/react';
import nx from '@nx/eslint-plugin';

// The React lint set of every project that renders JSX, spread in place of
// `nx.configs['flat/react']`: on ESLint 10 that preset alone drops the `react/`
// and `jsx-a11y/` rules and all but two `react-hooks` ones.
//
// Composed HERE, not in each project: a project importing the package itself
// would depend on it in the nx graph.
export default [...nx.configs['flat/react'], ...reactConfig];
