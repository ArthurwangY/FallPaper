package main

import (
	"bytes"
	"context"
	"encoding/base64"
	"fmt"
	"image"
	"image/jpeg"
	"image/png"
	"strings"

	"github.com/nfnt/resize"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"

	"fallpaper/backend/models"
)

type App struct {
	ctx     context.Context
	db      *gorm.DB
	project *models.Project
}

func NewApp() *App {
	return &App{}
}

// Startup callback
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// 创建新项目
func (a *App) CreateProject(path, name string) error {
	db, err := gorm.Open(sqlite.Open(path), &gorm.Config{})
	if err != nil {
		return err
	}

	err = db.AutoMigrate(&models.Project{}, &models.Table{}, &models.Column{}, &models.Row{}, &models.Cell{})
	if err != nil {
		return err
	}

	// 创建默认表
	table := models.Table{
		Name: "错题本",
		Columns: []models.Column{
			{Name: "题目", Key: "col_question", Type: "text", Width: 300, Order: 0},
			{Name: "图片", Key: "col_image", Type: "image", Width: 200, Order: 1},
			{Name: "答案", Key: "col_answer", Type: "text", Width: 300, Order: 2},
			{Name: "备注", Key: "col_note", Type: "text", Width: 200, Order: 3},
		},
	}
	db.Create(&table)

	a.db = db
	a.project = &models.Project{Name: name, Path: path}
	return nil
}

// 打开项目
func (a *App) OpenProject(path string) error {
	db, err := gorm.Open(sqlite.Open(path), &gorm.Config{})
	if err != nil {
		return err
	}

	err = db.AutoMigrate(&models.Project{}, &models.Table{}, &models.Column{}, &models.Row{}, &models.Cell{})
	if err != nil {
		return err
	}

	a.db = db
	a.project = &models.Project{Path: path}
	return nil
}

// 获取所有表
func (a *App) GetTables() ([]models.Table, error) {
	var tables []models.Table
	err := a.db.Find(&tables).Error
	return tables, err
}

// 获取表格结构（列定义）
func (a *App) GetTableStructure(tableID uint) ([]models.Column, error) {
	var cols []models.Column
	err := a.db.Where("table_id = ?", tableID).Order("order ASC").Find(&cols).Error
	return cols, err
}

// 获取行数据（分页）
func (a *App) GetRows(tableID uint, limit, offset int) ([]models.Row, error) {
	var rows []models.Row
	err := a.db.Where("table_id = ?", tableID).Limit(limit).Offset(offset).Find(&rows).Error
	if err != nil {
		return nil, err
	}

	// 预加载 Cells
	for i := range rows {
		a.db.Where("row_id = ?", rows[i].ID).Find(&rows[i].Cells)
	}
	return rows, nil
}

// 创建新行
func (a *App) CreateRow(tableID uint) (uint, error) {
	row := models.Row{TableID: tableID}
	err := a.db.Create(&row).Error
	return row.ID, err
}

// 更新单元格
func (a *App) UpdateCell(rowID, columnID uint, value string) error {
	cell := models.Cell{RowID: rowID, ColumnID: columnID, Value: value}
	return a.db.Save(&cell).Error
}

// 上传图片（转 Base64）
func (a *App) UploadImage(fileData []byte, mimeType string) (string, error) {
	img, _, err := image.Decode(bytes.NewReader(fileData))
	if err != nil {
		return "", err
	}

	// 压缩缩放（最大宽度 2000px）
	img = resize.Resize(2000, 0, img, resize.Lanczos3)

	var buf bytes.Buffer
	if strings.Contains(mimeType, "png") {
		png.Encode(&buf, img)
	} else {
		jpeg.Encode(&buf, img, &jpeg.Options{Quality: 80})
	}

	base64Str := base64.StdEncoding.EncodeToString(buf.Bytes())
	return fmt.Sprintf("%s;base64,%s", mimeType, base64Str), nil
}

// 删除行
func (a *App) DeleteRow(rowID uint) error {
	return a.db.Delete(&models.Row{}, rowID).Error
}

// 保存项目
func (a *App) SaveProject() error {
	// SQLite 自动保存，此处可留空或做额外处理
	return nil
}
