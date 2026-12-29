// Valid but odd code for each language: quotes, comment signs and multi-line strings that can
// confuse a line-by-line reader. `TODO: implement` stands only inside strings here, so nothing may
// be flagged, and a real comment below the sample still has to be found. With `gap: true`, the
// reader still takes the text in the string for a comment.
const TODO = 'TODO: implement';
const TRIPLE = '"""';

const slash = (...extensions) => ({ extensions, comment: `// ${TODO}` });
const hash = (...extensions) => ({ extensions, comment: `# ${TODO}` });
const dash = (...extensions) => ({ extensions, comment: `-- ${TODO}` });
const block = (...extensions) => ({ extensions, comment: `/* ${TODO} */` });
const page = (...extensions) => ({ extensions, comment: `<!-- ${TODO} -->` });

export const SAMPLES = [
  {
    ...slash('js', 'mjs', 'cjs', 'ts', 'mts', 'cts', 'jsx', 'tsx'),
    lines: ['const a = `', `// ${TODO}`, "it's ${b ? `x ${c}` : '`'} \\``;", 'const r = /["\'`]/g;', 'const u = "https://x.test/*";', "const q = 'it\\'s \"';"],
  },
  { ...slash('jsx', 'tsx'), lines: ['const a = <p>it\'s a ` tick</p>;', 'const b = <a href="//x.test/*">don\'t</a>;'] },
  { ...slash('java'), lines: [`String s = ${TRIPLE}`, `    // ${TODO} \\${TRIPLE}`, '    it\'s "here', `    ${TRIPLE};`, 'char c = \'"\';'] },
  { ...slash('kt', 'kts'), lines: [`val s = ${TRIPLE}`, `    // ${TODO} \\`, '    it\'s "here', `    \\${TRIPLE}`, 'val c = \'"\''] },
  { ...slash('scala'), lines: [`val s = ${TRIPLE}`, `    // ${TODO}`, `    it's "here"${TRIPLE}`, 'val c = \'"\''] },
  { ...slash('groovy', 'gradle'), lines: ["def s = '''", `// ${TODO}`, 'it\'s """ here', "'''", `def t = ${TRIPLE}a /* b${TRIPLE}`] },
  { ...slash('go'), lines: ['path := `C:\\`', 'text := `', `// ${TODO}`, 'it\'s "here', '`', "quote := '\"'", "tick := '`'"] },
  { ...slash('rs'), lines: ['let s = r#"', `// ${TODO}`, 'a "quote" \\', '"#;', "fn name<'a>(text: &'a str) -> &'a str { text }", "let c = '\"';"] },
  { ...slash('swift'), lines: [`let s = ${TRIPLE}`, `  // ${TODO} \\${TRIPLE}`, '  it\'s "here', `  ${TRIPLE}`, 'let u = "https://x.test/*"'] },
  { ...slash('dart'), gap: true, lines: ["var s = '''", `// ${TODO}`, 'a "quote', "''';", 'var u = "it\'s https://x.test/*";'] },
  { ...slash('c', 'h', 'cc', 'cpp', 'cxx', 'hh', 'hpp', 'hxx', 'm', 'mm'), lines: ["char q = '\"';", "char t = '\\'';", 'char *u = "it\'s https://x.test/*";', "// don't stop"] },
  { ...slash('cc', 'cpp', 'cxx', 'hh', 'hpp', 'hxx'), gap: true, lines: ['auto s = R"(', `// ${TODO}`, 'a "quote', ')";', 'int n = 1\'000\'0;'] },
  {
    ...slash('cs'),
    lines: ['var a = @"C:\\";', 'var b = @"', `// ${TODO} ""quoted""`, '";', `var c = ${TRIPLE}"`, `  a ${TRIPLE} b // ${TODO}`, `  ${TRIPLE}";`, "char q = '\"';"],
  },
  { ...slash('php'), gap: true, lines: ['<?php', '$s = <<<TEXT', `// ${TODO}`, 'it\'s "here', 'TEXT;', "$q = 'it\\'s \"';", "$u = 'https://x.test/*';"] },
  { ...slash('zig'), lines: ['const s =', `    \\\\// ${TODO} "`, '    \\\\it\'s here', '    ;', "const c = '\"';"] },
  { ...slash('sol'), lines: ['string s = "it\'s https://x.test/*";', "string t = '\"';"] },
  { ...slash('scss', 'less'), lines: ['a { content: "/*"; background: url(//x.test/a.png); }', "b::after { content: '\"'; }", "// don't stop"] },
  { ...slash('fs', 'fsx', 'fsi'), lines: ["let x' = 1", '(* a " quote', '   that\'s all *)', `let s = ${TRIPLE}`, `// ${TODO} \\`, TRIPLE, 'let p = @"C:\\"', 'let y = (*) 2 3'] },
  { ...slash('glsl', 'hlsl', 'wgsl', 'metal'), lines: ["// don't stop", 'float a = b/c; /* it\'s "fine */'] },
  { ...slash('proto', 'prisma'), lines: ["/// don't stop", 'option a = "it\'s https://x.test/*";'] },
  { ...slash('bicep'), lines: ["var s = '''", `// ${TODO} \\`, 'it\'s "here', "'''", "var u = 'https://x.test/*'"] },
  { ...block('css', 'scss', 'less'), lines: ['a::after { content: "/*"; }', "/* don't stop */", 'b { background: url("data:image/png;base64,//8="); }'] },
  { ...page('html', 'htm', 'vue', 'svelte', 'astro'), lines: ["<p>it's a \" quote</p>", '<script src="/a.js"></script>', '<script>', "const a = '<!-- b';", '</script>', '<style>', 'a::after { content: "/*"; }', '</style>'] },
  { ...hash('py'), lines: [`s = ${TRIPLE}`, `# ${TODO} \\${TRIPLE}`, 'it\'s "here', TRIPLE, "q = '\"'", 'n = 7 // 2', "t = r'''a # b'''"] },
  { ...hash('rb'), lines: ['s = <<~TEXT', `  # ${TODO}`, '  it\'s "here', 'TEXT', 'r = /["\'#]/', 'u = "a#{b}#c"'] },
  { ...hash('sh', 'bash', 'zsh'), lines: ['cat <<EOF', `# ${TODO}`, 'it\'s "here', 'EOF', "echo 'it'\\''s'", 'echo it\\\'s "$#" ${#a} a#b', 'echo "', `# ${TODO}`, '"'] },
  { ...hash('ps1', 'psm1'), lines: ['$s = @"', `# ${TODO}`, 'it\'s "here', '"@', "$q = 'it''s \"'", '$t = "a `" b"', '$p = "C:\\"'] },
  { ...hash('yml', 'yaml'), lines: ["title: it's a \" quote", 'url: https://x.test/#top', "name: 'it''s \"'"] },
  { ...hash('toml'), lines: [`s = ${TRIPLE}`, `# ${TODO}`, 'it\'s "here', TRIPLE, "p = 'C:\\'", "t = '''a # b'''"] },
  { ...hash('tf', 'tfvars', 'hcl'), lines: ['s = <<-EOT', `  # ${TODO}`, '  it\'s "here', '  EOT', 'u = "a${b["c"]}#d"'] },
  { ...hash('r'), lines: ["q <- '\"'", 'u <- "it\'s #1"'] },
  { ...hash('pl', 'pm'), lines: ['my $s = <<"EOT";', `# ${TODO}`, 'it\'s "here', 'EOT', 'my $n = $#list;', "my $q = 'it\\'s \"';"] },
  { ...hash('ex', 'exs'), gap: true, lines: [`s = ${TRIPLE}`, `# ${TODO}`, 'it\'s "here', TRIPLE, 'u = "a#{b}#c"', 'q = ?"'] },
  { ...hash('jl'), lines: [`s = ${TRIPLE}`, `# ${TODO}`, 'it\'s "here', TRIPLE, "t = a'", "q = '\"'"] },
  { ...hash('dockerfile', 'containerfile'), lines: ['LABEL a="it\'s #1"', "RUN echo it\\'s fine"] },
  { ...hash('mk'), lines: ["a = it's a \" quote", '\t@echo "a#b"'] },
  { ...hash('nim'), lines: [`let s = ${TRIPLE}`, `# ${TODO} \\`, 'it\'s "here', TRIPLE, "let n = 10'i32", '#[ a " quote', "that's all ]#"] },
  { ...hash('cr'), lines: ['s = <<-TEXT', `  # ${TODO}`, '  it\'s "here', '  TEXT', "q = '\"'"] },
  { ...hash('gd'), lines: [`var s = ${TRIPLE}`, `# ${TODO}`, 'it\'s "here', TRIPLE, 'var c = "#ff0000"'] },
  { ...hash('fish'), lines: ["echo it\\'s \\\"fine", "set s '", `# ${TODO}`, "'", 'echo a#b'] },
  { ...hash('graphql', 'gql'), lines: [TRIPLE, `# ${TODO}`, 'it\'s "here', TRIPLE, 'type A { b(c: String = "#1"): Int }'] },
  { ...hash('cmake'), lines: ['set(A [=[', `# ${TODO}`, 'it\'s "here ]]', ']=])', 'set(B -DC=\\"d)', "message(it's)", 'message("', `# ${TODO}`, '")'] },
  { ...dash('sql'), lines: ["select 'it''s -- one' as a, \"b--c\";", "/* it's */ select 1;"] },
  { ...dash('lua'), gap: true, lines: ['local s = [[', `-- ${TODO}`, 'it\'s "here', ']]', "local q = 'it\\'s \"'"] },
  { ...dash('hs'), lines: ["x' = 1", "q = '\"'", '{- it\'s "fine -}', 's = "a -- b"'] },
];
