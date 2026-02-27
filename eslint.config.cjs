const js = require("@eslint/js");
const tseslint = require("typescript-eslint");
const globals = require("globals");

module.exports = [
	{
		ignores: ["dist/**", "node_modules/**", "coverage/**", "eslint.config.cjs", ".husky/**"]
	},
	js.configs.recommended,
	...tseslint.configs.recommended,
	{
		files: ["src/**/*.ts"],
		languageOptions: {
			parser: tseslint.parser,
			parserOptions: {
				project: true,
				tsconfigRootDir: __dirname
			},
			globals: {
				...globals.node
			}
		},
		rules: {
			"eqeqeq": ["error", "always"],
			"no-implicit-coercion": "error",
			"no-duplicate-imports": "error",
			"@typescript-eslint/no-floating-promises": "error",
			"@typescript-eslint/no-misused-promises": "error",
			"@typescript-eslint/no-unnecessary-condition": "error",
			"@typescript-eslint/consistent-type-imports": "error",
			"@typescript-eslint/no-explicit-any": "error"
		}
	},
	{
		files: ["test/**/*.js"],
		languageOptions: {
			globals: {
				...globals.node,
				...globals.jest
			}
		},
		rules: {
			"@typescript-eslint/no-require-imports": "off",
			"no-unused-vars": ["error", { "argsIgnorePattern": "^_" }]
		}
	},
	{
		files: ["scripts/**/*.js"],
		languageOptions: {
			globals: {
				...globals.node
			}
		},
		rules: {
			"@typescript-eslint/no-require-imports": "off"
		}
	}
];
