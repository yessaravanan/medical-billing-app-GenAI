import re

# Read the file
with open('src/app/pages/insights/insights.component.ts', 'r') as f:
    content = f.read()

# Fix template literals with complex interpolation
def fix_template_literal(match):
    template = match.group(0)
    # Replace ${variable} with ' + variable + '
    fixed = re.sub(r'\$\{([^}]+)\}', r" + \1 + ", template)
    # Replace the backticks with quotes
    fixed = fixed.replace('`', "'")
    return fixed

# Find and replace template literals with complex interpolation
pattern = r'`[^`]*\$\{[^}]+\}[^`]*`'
content = re.sub(pattern, fix_template_literal, content)

# Write the fixed content back
with open('src/app/pages/insights/insights.component.ts', 'w') as f:
    f.write(content)

print("✅ Template literals fixed!")
