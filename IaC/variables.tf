variable "aws_region" {
  type        = string
  description = "AWS region for regional resources."
  default     = "us-east-1"
}

variable "name_prefix" {
  type        = string
  description = "Name prefix for all resources."
  default     = "short-links"
}

variable "vpc_id" {
  type        = string
  description = "VPC id where ALB and ECS services run."
}

variable "public_subnet_ids" {
  type        = list(string)
  description = "Public subnet ids for the internet-facing ALB."
}

variable "private_subnet_ids" {
  type        = list(string)
  description = "Private subnet ids for ECS tasks."
}

variable "create_service_image" {
  type        = string
  description = "Container image URI for create-service."
}

variable "redirect_service_image" {
  type        = string
  description = "Container image URI for redirect-service."
}

variable "public_base_url" {
  type        = string
  description = "Public base URL used when returning short URLs."
}

variable "desired_count_create" {
  type        = number
  description = "Desired ECS task count for create-service."
  default     = 2
}

variable "desired_count_redirect" {
  type        = number
  description = "Desired ECS task count for redirect-service."
  default     = 2
}

variable "create_rate_limit_per_5_min" {
  type        = number
  description = "WAF rate limit for creation requests per IP over a rolling 5-minute window."
  default     = 1000
}

variable "code_range_block_size" {
  type        = number
  description = "Number of short-code IDs each create-service task reserves per range allocation."
  default     = 10000
}

variable "max_request_bytes" {
  type        = number
  description = "Maximum create-service request body size in bytes."
  default     = 4096
}

variable "max_url_length" {
  type        = number
  description = "Maximum accepted original URL length."
  default     = 2048
}

variable "tags" {
  type        = map(string)
  description = "Tags applied to taggable resources."
  default     = {}
}
