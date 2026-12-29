// Dot colors for the "AWS Services I've Worked With" pills on the About page. Those come
// from the `aws` list in content/about/skills.yml. A service added there needs a color
// here too, or its dot falls back to defaultTagColor.

// ════════════════════════════════════
// Color aliases: reusable palette
// ════════════════════════════════════
const aliases = {
  aws_orange: '#cf7125',
  aws_blue: '#3e47c5',
  aws_green: '#518433',
  aws_purple: '#774fd5',
  aws_pink: '#c43b6b',
  aws_red: '#c53836',
  aws_teal: '#4b9984'
} as const

// ════════════════════════════════════
// Service => color mapping
// ════════════════════════════════════
const tagColors: Record<string, string> = {
  'API Gateway': aliases.aws_purple,
  'Athena': aliases.aws_purple,
  'Aurora & RDS': aliases.aws_blue,
  'Bedrock': aliases.aws_teal,
  'CloudFormation': aliases.aws_pink,
  'CloudFront': aliases.aws_purple,
  'CloudTrail': aliases.aws_pink,
  'CloudWatch': aliases.aws_pink,
  'Code Family': aliases.aws_blue,
  'DynamoDB': aliases.aws_blue,
  'EC2': aliases.aws_orange,
  'ECR': aliases.aws_orange,
  'ECS': aliases.aws_orange,
  'ElastiCache': aliases.aws_blue,
  'EventBridge': aliases.aws_pink,
  'Fargate': aliases.aws_orange,
  'Firehose': aliases.aws_purple,
  'Glue': aliases.aws_purple,
  'IAM': aliases.aws_red,
  'Lambda': aliases.aws_orange,
  'OpenSearch': aliases.aws_purple,
  'Route 53': aliases.aws_purple,
  'S3 Family': aliases.aws_green,
  'Secrets Manager': aliases.aws_red,
  'SES': aliases.aws_blue,
  'Snow Family': aliases.aws_green,
  'SNS': aliases.aws_pink,
  'SQS': aliases.aws_pink,
  'VPC': aliases.aws_purple
}

const defaultTagColor = '#000000ff'

export function useTagColors() {
  const getTagColor = (tag: string): string => tagColors[tag] || defaultTagColor
  return { getTagColor }
}
