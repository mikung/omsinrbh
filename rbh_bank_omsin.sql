/*
 Navicat Premium Data Transfer

 Source Server         : 10.10.1.1
 Source Server Type    : MariaDB
 Source Server Version : 110410 (11.4.10-MariaDB-log)
 Source Host           : 10.10.1.1:3306
 Source Schema         : hos

 Target Server Type    : MariaDB
 Target Server Version : 110410 (11.4.10-MariaDB-log)
 File Encoding         : 65001

 Date: 07/05/2026 16:00:36
*/

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table structure for rbh_bank_omsin
-- ----------------------------
DROP TABLE IF EXISTS `rbh_bank_omsin`;
CREATE TABLE `rbh_bank_omsin` (
  `id` int(13) NOT NULL AUTO_INCREMENT,
  `staff_id` varchar(9) DEFAULT NULL,
  `pname` varchar(50) DEFAULT NULL,
  `fname` varchar(250) DEFAULT NULL,
  `lname` varchar(250) DEFAULT NULL,
  `cid` varchar(13) DEFAULT NULL,
  `startdate` date DEFAULT NULL,
  `per_status` varchar(5) DEFAULT NULL,
  `emp_type` varchar(50) DEFAULT NULL,
  `enddate` date DEFAULT NULL,
  `per_age` int(4) unsigned DEFAULT NULL,
  `group_id` varchar(50) DEFAULT NULL,
  `groupname` varchar(512) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=MyISAM AUTO_INCREMENT=1286991 DEFAULT CHARSET=tis620 COLLATE=tis620_thai_ci;

SET FOREIGN_KEY_CHECKS = 1;
