variable "aws_region" {
  type    = string
  default = "ap-south-1"
}
variable "project_name" {
  type    = string
  default = "arunops"
}
variable "environment" {
  type    = string
  default = "dev"
}
variable "vpc_cidr" {
  type    = string
  default = "10.50.0.0/16"
}
variable "kubernetes_version" {
  type    = string
  default = "1.33"
}
variable "db_name" {
  type    = string
  default = "arunops"
}
variable "db_username" {
  type    = string
  default = "arunopsadmin"
}
variable "db_password" {
  type        = string
  sensitive   = true
  description = "Set in terraform.tfvars; never commit the file"
}
variable "admin_cidr_blocks" {
  type        = list(string)
  default     = ["0.0.0.0/0"]
  description = "Restrict to your public IP/32 before apply"
}
