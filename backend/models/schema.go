package models

import (
	"time"
)

type Project struct {
	ID       uint `gorm:"primaryKey"` //backquote is different from ' careful!!! it usually used to define Struct Tags in go
	Name     string
	Path     string
	Table    []Table
	UpdateAt time.Time
}

type Table struct {
	ID        uint `gorm:"primaryKey"`
	ProjectID uint
	Name      string
	Columns   []Column `gorm:"foreignKey:TableID;constraint:OnDelete:CASCADE"`
	row       []Row    `gorm:"foreignKey:TableID;constraint:OnDelete:CASCADE"`
}

type Column struct {
	ID      uint `gorm:"primaryKey"`
	TableID uint
	Name    string
	Key     string
	Type    string //text,image,number,select,date
	Options string //josn 配置
	Width   int
	Order   int
}
type Row struct {
	ID        uint `gorm:"primaryKey"`
	TableID   uint
	Cells     []Cell `gorm:"foreignKey:RowID;constraint:OnDelete:CASCADE"`
	UpdatedAt time.Time
}

// Cell 单元格
type Cell struct {
	ID       uint `gorm:"primaryKey"`
	RowID    uint
	ColumnID uint
	Value    string // 文本 / Base64 / URL
}
